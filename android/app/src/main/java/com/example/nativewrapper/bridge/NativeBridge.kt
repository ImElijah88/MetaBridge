package com.example.nativewrapper.bridge

import android.app.Activity
import android.util.Base64
import android.webkit.JavascriptInterface
import android.webkit.WebView
import com.example.nativewrapper.media.MediaManager
import com.example.nativewrapper.wearables.WearablesViewModel
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.*
import java.io.File

class NativeBridge(
    private val activity: Activity,
    private val webView: WebView,
    private val viewModel: WearablesViewModel,
    private val mediaManager: MediaManager,
    private val scope: CoroutineScope
) {
    private val json = Json { ignoreUnknownKeys = true }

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
            else -> sendError(id, "Method $type not implemented")
        }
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

    private fun dispatchToWeb(jsonPayload: String) {
        webView.post {
            webView.evaluateJavascript("window.meta._receive($jsonPayload)", null)
        }
    }
}
