package com.imsolver.metabridgeandroid.audio

import android.content.Context
import android.media.AudioDeviceInfo
import android.media.AudioManager
import android.util.Log
import com.imsolver.metabridgeandroid.models.AudioState
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put

class AppAudioManager(
    private val context: Context,
    private val onEvent: (String, JsonObject?) -> Unit
) {
    private val focusManager = AudioFocusManager(
        context,
        onFocusChange = { granted ->
            onEvent("audioFocusChanged", buildJsonObject { put("granted", granted) })
            if (granted) onEvent("audioFocusGranted", null)
            else onEvent("audioFocusLost", null)
        },
        onRouteChange = { route ->
            onEvent("audioRouteChanged", buildJsonObject { put("route", route) })
        }
    )

    fun startWebAudioSession(): Boolean {
        stopAllSessions()
        val success = focusManager.requestFocus("web")
        if (success) {
            // For Meta glasses, we might want to force SCO if connected
            focusManager.startBluetoothSco()
        }
        return success
    }

    fun stopWebAudioSession() {
        if (focusManager.currentOwner == "web") {
            focusManager.stopBluetoothSco()
            focusManager.abandonFocus()
        }
    }

    fun startNativeAudioSession(): Boolean {
        stopAllSessions()
        val success = focusManager.requestFocus("native")
        return success
    }

    fun stopNativeAudioSession() {
        if (focusManager.currentOwner == "native") {
            focusManager.abandonFocus()
        }
    }

    fun playTTS(text: String): Boolean {
        stopAllSessions()
        val success = focusManager.requestFocus("tts")
        if (success) {
            Log.d("AppAudioManager", "Speaking text: $text")
            // TODO: Actually integrate TTS engine here
            // For now we simulate completion after 2 seconds
            android.os.Handler(android.os.Looper.getMainLooper()).postDelayed({
                if (focusManager.currentOwner == "tts") {
                    focusManager.abandonFocus()
                    onEvent("ttsCompleted", null)
                }
            }, 2000)
        }
        return success
    }

    fun getAudioState(): AudioState {
        return focusManager.getAudioState()
    }

    private fun stopAllSessions() {
        when (focusManager.currentOwner) {
            "web" -> stopWebAudioSession()
            "native" -> stopNativeAudioSession()
            "tts" -> {
                // Stop TTS engine if running
                focusManager.abandonFocus()
            }
        }
    }

    fun onDestroy() {
        focusManager.onDestroy()
    }
}
