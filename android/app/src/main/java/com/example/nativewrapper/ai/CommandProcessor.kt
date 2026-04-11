package com.example.nativewrapper.ai

import android.content.Context
import com.example.nativewrapper.media.MediaManager
import com.example.nativewrapper.wearables.WearablesManager
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

class CommandProcessor(
    private val context: Context,
    private val intelligenceManager: IntelligenceManager,
    private val mediaManager: MediaManager,
    private val wearablesManager: WearablesManager
) {
    private val scope = CoroutineScope(Dispatchers.Main)

    fun executeCommand(command: String) {
        when (command) {
            "Take a photo" -> captureAndNotify()
            "What am I looking at?" -> analyzeAndSpeak()
            "Identify this object" -> analyzeAndSpeak("Identify the main object in this image and describe it briefly.")
            "Start neural stream" -> mediaManager.startSession()
            "Stop neural stream" -> mediaManager.stopSession()
        }
    }

    private fun captureAndNotify() {
        scope.launch(Dispatchers.IO) {
            val file = mediaManager.capturePhoto()
            if (file != null) {
                // TODO: Play success sound or TTS
            }
        }
    }

    private fun analyzeAndSpeak(prompt: String = "Describe what is in this image briefly.") {
        scope.launch {
            val file = mediaManager.capturePhoto() ?: return@launch
            val description = intelligenceManager.analyzeImage(file, prompt)
            if (description != null) {
                // TODO: Route to TTS
            }
        }
    }
}

