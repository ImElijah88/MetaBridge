package com.example.nativewrapper.wearables

import kotlinx.serialization.json.JsonObject

/**
 * Interface for managing wearable device lifecycle and features.
 * This abstracts the Meta Wearables Device Access Toolkit.
 */
interface WearablesManager {
    fun connect(onResult: (Boolean) -> Unit)
    fun disconnect()
    fun startCamera(onResult: (Boolean) -> Unit)
    fun stopCamera()
    fun getDeviceState(): JsonObject
    
    // Callbacks for events
    var onDeviceConnected: (() -> Unit)?
    var onDeviceDisconnected: (() -> Unit)?
    var onCameraStarted: (() -> Unit)?
    var onCameraStopped: (() -> Unit)?
}
