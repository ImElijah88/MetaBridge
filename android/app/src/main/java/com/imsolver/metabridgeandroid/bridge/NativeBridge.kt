package com.imsolver.metabridgeandroid.bridge

import android.app.Activity
import android.util.Base64
import android.webkit.JavascriptInterface
import android.webkit.WebView
import com.imsolver.metabridgeandroid.ai.IntelligenceManager
import com.imsolver.metabridgeandroid.audio.AppAudioManager
import com.imsolver.metabridgeandroid.config.AppConfig
import com.imsolver.metabridgeandroid.media.MediaManager
import com.imsolver.metabridgeandroid.wearables.WearablesViewModel
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.*
import java.io.File
import java.net.URL
import android.graphics.BitmapFactory

class NativeBridge(
    private val activity: Activity,
    private val webView: WebView,
    private val viewModel: WearablesViewModel,
    private val mediaManager: MediaManager,
    private val scope: CoroutineScope
) {
    private val json = Json { ignoreUnknownKeys = true }
    private val aiManager = IntelligenceManager(AppConfig.GEMINI_API_KEY)
    private val audioManager = AppAudioManager(activity) { type, payload ->
        sendEvent(type, payload)
    }

    @JavascriptInterface
    fun postMessage(jsonString: String) {
        try {
            val request = json.parseToJsonElement(jsonString).jsonObject
            val type = request["type"]?.jsonPrimitive?.content
            val id = request["id"]?.jsonPrimitive?.content ?: "unknown"
            
            handleRequest(id, type, request["payload"]?.jsonObject)
        } catch (e: Exception) {
            sendError("unknown", "Invalid message format: ${e.message}")
        }
    }

    private fun handleRequest(id: String, type: String?, payload: JsonObject?) {
        when (type) {
            "startRegistration" -> {
                viewModel.startRegistration(activity)
                sendResponse(id, true)
            }
            "startUnregistration" -> {
                viewModel.startUnregistration(activity)
                sendResponse(id, true)
            }
            "toggleStreaming" -> {
                viewModel.toggleStreaming(activity) { 
                    // Auto-grant for bridge mode
                    com.meta.wearable.dat.core.types.PermissionStatus.Granted 
                }
                sendResponse(id, true)
            }
            "takePhoto" -> {
                scope.launch(Dispatchers.IO) {
                    mediaManager.capturePhoto()?.let { file ->
                        val base64 = encodeFileToBase64(file)
                        sendResponse(id, true, buildJsonObject { 
                            put("image", base64)
                            put("path", file.absolutePath)
                        })
                    } ?: sendError(id, "Capture failed. Is stream active?")
                }
            }
            "getRegistrationState" -> {
                val state = viewModel.uiState.value.registrationState.toString()
                sendResponse(id, true, buildJsonObject { put("state", state) })
            }
            "getStreamState" -> {
                val state = viewModel.uiState.value.streamSessionState.toString()
                sendResponse(id, true, buildJsonObject { put("state", state) })
            }
            "analyzeImage" -> {
                val prompt = payload?.get("prompt")?.jsonPrimitive?.content ?: "What do you see?"
                scope.launch(Dispatchers.IO) {
                    mediaManager.capturePhoto()?.let { file ->
                        val bitmap = BitmapFactory.decodeFile(file.absolutePath)
                        val result = aiManager.analyzeVisualContext(bitmap, prompt)
                        if (result != null) {
                            sendResponse(id, true, buildJsonObject { put("analysis", result) })
                        } else {
                            sendError(id, "AI Analysis failed")
                        }
                    } ?: sendError(id, "Capture failed. Is stream active?")
                }
            }
            "speak" -> {
                val text = payload?.get("text")?.jsonPrimitive?.content ?: ""
                audioManager.playTTS(text)
                sendResponse(id, true)
            }
            "startAudioSession" -> {
                val success = audioManager.startWebAudioSession()
                sendResponse(id, success)
            }
            "stopAudioSession" -> {
                audioManager.stopWebAudioSession()
                sendResponse(id, true)
            }
            "registerApp" -> {
                val name = payload?.get("name")?.jsonPrimitive?.content ?: "New App"
                val appUrl = payload?.get("url")?.jsonPrimitive?.content ?: ""
                if (appUrl.isNotEmpty()) {
                    // This is a bit tricky because savedApps is in the Compose UI
                    // We'll send an event that the UI can listen to, or just use a callback
                    // For now, we'll assume the UI handles it via a shared state or event
                    sendEvent("appRegistered", buildJsonObject { 
                        put("name", name)
                        put("url", appUrl)
                    })
                    sendResponse(id, true)
                } else {
                    sendError(id, "URL is required")
                }
            }
            "callFunction" -> {
                val functionUrl = payload?.get("url")?.jsonPrimitive?.content ?: ""
                val data = payload?.get("data")?.jsonObject ?: buildJsonObject {}
                scope.launch(Dispatchers.IO) {
                    try {
                        // Simple POST request to Cloud Function
                        val connection = URL(functionUrl).openConnection() as java.net.HttpURLConnection
                        connection.requestMethod = "POST"
                        connection.doOutput = true
                        connection.setRequestProperty("Content-Type", "application/json")
                        connection.outputStream.use { it.write(json.encodeToString(data).toByteArray()) }
                        
                        val responseText = connection.inputStream.bufferedReader().use { it.readText() }
                        sendResponse(id, true, buildJsonObject { put("response", responseText) })
                    } catch (e: Exception) {
                        sendError(id, "Cloud Function failed: ${e.message}")
                    }
                }
            }
            "toggleAutoGrant" -> {
                val enabled = payload?.get("enabled")?.jsonPrimitive?.boolean ?: false
                (activity as? com.imsolver.metabridgeandroid.MainActivity)?.webViewPermissionManager?.autoGrant = enabled
                sendResponse(id, true)
            }
            else -> sendError(id, "Method $type not implemented")
        }
    }

    fun sendEvent(type: String, payload: JsonObject? = null) {
        val event = buildJsonObject {
            put("type", type)
            if (payload != null) put("payload", payload)
        }
        dispatchToWeb(json.encodeToString(event), isEvent = true)
    }

    private fun encodeFileToBase64(file: File): String {
        return Base64.encodeToString(file.readBytes(), Base64.NO_WRAP)
    }

    private fun sendResponse(id: String, success: Boolean, payload: JsonObject? = null) {
        val response = buildJsonObject {
            put("id", id)
            put("success", success)
            if (payload != null) put("payload", payload)
        }
        dispatchToWeb(json.encodeToString(response))
    }

    private fun sendError(id: String, message: String) {
        val response = buildJsonObject {
            put("id", id)
            put("success", false)
            put("error", message)
        }
        dispatchToWeb(json.encodeToString(response))
    }

    private fun dispatchToWeb(jsonPayload: String, isEvent: Boolean = false) {
        webView.post {
            val methodName = if (isEvent) "window.meta._emit" else "window.meta._receive"
            webView.evaluateJavascript("$methodName($jsonPayload)", null)
        }
    }
}
