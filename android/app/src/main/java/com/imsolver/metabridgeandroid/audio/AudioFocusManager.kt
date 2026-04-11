package com.imsolver.metabridgeandroid.audio

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.os.Build
import android.util.Log
import com.imsolver.metabridgeandroid.models.AudioState
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put

class AudioFocusManager(
    private val context: Context,
    private val onFocusChange: (Boolean) -> Unit,
    private val onRouteChange: (String) -> Unit
) {
    private val audioManager = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
    private var focusRequest: AudioFocusRequest? = null
    
    var currentOwner: String = "none"
        private set
        
    private var isFocusGranted: Boolean = false

    private val focusChangeListener = AudioManager.OnAudioFocusChangeListener { focusChange ->
        when (focusChange) {
            AudioManager.AUDIOFOCUS_GAIN -> {
                Log.d("AudioFocusManager", "Focus gained")
                isFocusGranted = true
                onFocusChange(true)
            }
            AudioManager.AUDIOFOCUS_LOSS,
            AudioManager.AUDIOFOCUS_LOSS_TRANSIENT,
            AudioManager.AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK -> {
                Log.d("AudioFocusManager", "Focus lost")
                isFocusGranted = false
                onFocusChange(false)
                // If we lost focus, we should probably stop whatever is playing
                // but we let the AppAudioManager handle the specific logic
            }
        }
    }

    private val noisyReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            if (AudioManager.ACTION_AUDIO_BECOMING_NOISY == intent?.action) {
                Log.d("AudioFocusManager", "Audio becoming noisy (unplugged)")
                // Handle headphones unplugged if needed
            }
        }
    }

    init {
        val filter = IntentFilter(AudioManager.ACTION_AUDIO_BECOMING_NOISY)
        context.registerReceiver(noisyReceiver, filter)
        
        // Listen for route changes (simplified)
        // In a real app, you'd use AudioDeviceCallback for more precision
    }

    fun requestFocus(owner: String): Boolean {
        if (currentOwner == owner && isFocusGranted) return true
        
        Log.d("AudioFocusManager", "Requesting focus for: $owner")
        
        val result = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val playbackAttributes = AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_MEDIA)
                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                .build()
            
            focusRequest = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
                .setAudioAttributes(playbackAttributes)
                .setAcceptsDelayedFocusGain(true)
                .setOnAudioFocusChangeListener(focusChangeListener)
                .build()
            
            audioManager.requestAudioFocus(focusRequest!!)
        } else {
            @Suppress("DEPRECATION")
            audioManager.requestAudioFocus(
                focusChangeListener,
                AudioManager.STREAM_MUSIC,
                AudioManager.AUDIOFOCUS_GAIN
            )
        }

        return if (result == AudioManager.AUDIOFOCUS_REQUEST_GRANTED) {
            currentOwner = owner
            isFocusGranted = true
            true
        } else {
            false
        }
    }

    fun abandonFocus() {
        Log.d("AudioFocusManager", "Abandoning focus for: $currentOwner")
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            focusRequest?.let { audioManager.abandonAudioFocusRequest(it) }
        } else {
            @Suppress("DEPRECATION")
            audioManager.abandonAudioFocus(focusChangeListener)
        }
        currentOwner = "none"
        isFocusGranted = false
    }

    fun getAudioState(): AudioState {
        return AudioState(
            currentOwner = currentOwner,
            focusGranted = isFocusGranted,
            route = getAudioRoute()
        )
    }

    private fun getAudioRoute(): String {
        return if (audioManager.isBluetoothA2dpOn || audioManager.isBluetoothScoOn) {
            "bluetooth"
        } else if (audioManager.isWiredHeadsetOn) {
            "headphones"
        } else {
            "speaker"
        }
    }
    
    fun startBluetoothSco() {
        Log.d("AudioFocusManager", "Starting Bluetooth SCO...")
        audioManager.startBluetoothSco()
        audioManager.isBluetoothScoOn = true
    }
    
    fun stopBluetoothSco() {
        Log.d("AudioFocusManager", "Stopping Bluetooth SCO...")
        audioManager.stopBluetoothSco()
        audioManager.isBluetoothScoOn = false
    }

    fun onDestroy() {
        try {
            context.unregisterReceiver(noisyReceiver)
        } catch (e: Exception) {}
    }
}
