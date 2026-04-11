package com.imsolver.metabridgeandroid.ai

import android.graphics.Bitmap
import android.util.Log
import com.google.ai.client.generativeai.GenerativeModel
import com.google.ai.client.generativeai.type.content
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class IntelligenceManager(apiKey: String, modelName: String = "gemini-1.5-flash") {
    private val generativeModel = GenerativeModel(
        modelName = modelName,
        apiKey = apiKey
    )

    suspend fun analyzeVisualContext(bitmap: Bitmap, prompt: String): String? = withContext(Dispatchers.IO) {
        try {
            val inputContent = content {
                image(bitmap)
                text(prompt)
            }
            
            val response = generativeModel.generateContent(inputContent)
            response.text
        } catch (e: Exception) {
            Log.e("IntelligenceManager", "Gemini analysis failed", e)
            null
        }
    }

    suspend fun processCommand(speech: String, commandList: List<String>): String? = withContext(Dispatchers.IO) {
        try {
            val prompt = """
                You are a command processor for smart glasses. 
                Given the user's speech, match it to the most likely command from the list below.
                If no command matches, return "NO_MATCH".
                Only return the command name exactly as it appears in the list.
                
                Commands:
                ${commandList.joinToString("\n")}
                
                User Speech: "$speech"
            """.trimIndent()

            val response = generativeModel.generateContent(prompt)
            val matched = response.text?.trim()
            if (matched != "NO_MATCH" && commandList.contains(matched)) {
                matched
            } else {
                null
            }
        } catch (e: Exception) {
            Log.e("IntelligenceManager", "Command processing failed", e)
            null
        }
    }
}
