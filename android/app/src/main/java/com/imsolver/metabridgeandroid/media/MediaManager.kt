package com.imsolver.metabridgeandroid.media

import android.content.Context
import android.graphics.Bitmap
import android.util.Log
import com.meta.wearable.dat.camera.StreamSession
import com.meta.wearable.dat.camera.startStreamSession
import com.meta.wearable.dat.camera.types.PhotoData
import com.meta.wearable.dat.camera.types.StreamConfiguration
import com.meta.wearable.dat.camera.types.StreamSessionState
import com.meta.wearable.dat.camera.types.VideoQuality
import com.meta.wearable.dat.core.Wearables
import com.meta.wearable.dat.core.selectors.AutoDeviceSelector
import kotlinx.coroutines.*
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import java.io.File
import java.io.FileOutputStream
import java.text.SimpleDateFormat
import java.util.*

class MediaManager(private val context: Context) {
    private val scope = CoroutineScope(Dispatchers.IO + SupervisorJob())
    private var streamSession: StreamSession? = null
    
    private val _isStreaming = MutableStateFlow(false)
    val isStreaming: StateFlow<Boolean> = _isStreaming

    private val _lastCapturedPhoto = MutableStateFlow<Bitmap?>(null)
    val lastCapturedPhoto: StateFlow<Bitmap?> = _lastCapturedPhoto

    fun startSession() {
        if (streamSession != null) return

        scope.launch {
            try {
                val session = Wearables.startStreamSession(
                    context,
                    AutoDeviceSelector(),
                    StreamConfiguration(VideoQuality.MEDIUM, 24)
                )
                streamSession = session

                session.state.collect { state ->
                    _isStreaming.value = state == StreamSessionState.STREAMING
                    if (state == StreamSessionState.STOPPED) {
                        stopSession()
                    }
                }
            } catch (e: Exception) {
                Log.e("MediaManager", "Failed to start stream session", e)
            }
        }
    }

    fun stopSession() {
        streamSession?.close()
        streamSession = null
        _isStreaming.value = false
    }

    suspend fun capturePhoto(): File? {
        val session = streamSession ?: return null
        if (_isStreaming.value.not()) return null

        return try {
            val result = session.capturePhoto()
            if (result.isSuccess) {
                val photoData = result.getOrNull()
                if (photoData is PhotoData.Bitmap) {
                    val bitmap = photoData.bitmap
                    _lastCapturedPhoto.value = bitmap
                    saveBitmap(bitmap)
                } else {
                    null
                }
            } else {
                null
            }
        } catch (e: Exception) {
            Log.e("MediaManager", "Capture failed", e)
            null
        }
    }

    private fun saveBitmap(bitmap: Bitmap): File {
        val timeStamp = SimpleDateFormat("yyyyMMdd_HHmmss", Locale.US).format(Date())
        val storageDir = File(context.filesDir, "captures")
        if (!storageDir.exists()) storageDir.mkdirs()
        
        val file = File(storageDir, "IMG_$timeStamp.jpg")
        FileOutputStream(file).use { out ->
            bitmap.compress(Bitmap.CompressFormat.JPEG, 90, out)
        }
        return file
    }
}

