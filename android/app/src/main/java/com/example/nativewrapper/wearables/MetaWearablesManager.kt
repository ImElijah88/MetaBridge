package com.example.nativewrapper.wearables

import android.content.Context
import android.util.Log
import com.meta.wearable.dat.core.Wearables
import com.meta.wearable.dat.core.types.Device
import com.meta.wearable.dat.core.types.DeviceState
import com.example.nativewrapper.media.MediaManager
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.collect
import kotlinx.coroutines.launch
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put

class MetaWearablesManager(private val context: Context) : WearablesManager {

    private val deviceManager = Wearables.getDeviceManager()
    private val mediaManager = MediaManager(context)
    private val scope = CoroutineScope(Dispatchers.Main + Job())
    private var connectedDevice: Device? = null
    private var deviceState: DeviceState? = null

    override var onDeviceConnected: (() -> Unit)? = null
    override var onDeviceDisconnected: (() -> Unit)? = null
    override var onCameraStarted: (() -> Unit)? = null
    override var onCameraStopped: (() -> Unit)? = null

    init {
        observeDeviceState()
    }

    private fun observeDeviceState() {
        scope.launch {
            deviceManager.getConnectedDeviceFlow().collect { device ->
                connectedDevice = device
                if (device != null) {
                    onDeviceConnected?.invoke()
                    observeIndividualDeviceState(device)
                } else {
                    onDeviceDisconnected?.invoke()
                }
            }
        }
    }

    private fun observeIndividualDeviceState(device: Device) {
        scope.launch {
            device.getStateFlow().collect { state ->
                deviceState = state
            }
        }
    }

    override fun connect(onResult: (Boolean) -> Unit) {
        Log.d("MetaWearables", "Starting device discovery...")
        scope.launch {
            try {
                // For simplicity in the bridge, we'll connect to the first discovered device
                // In a real app, the user would select from a list
                deviceManager.getDiscoveredDevicesFlow().collect { devices ->
                    if (devices.isNotEmpty()) {
                        val device = devices.first()
                        deviceManager.connect(device)
                        onResult(true)
                    }
                }
            } catch (e: Exception) {
                Log.e("MetaWearables", "Connection failed", e)
                onResult(false)
            }
        }
    }

    override fun disconnect() {
        scope.launch {
            connectedDevice?.let {
                deviceManager.disconnect(it)
            }
        }
    }

    override fun startCamera(onResult: (Boolean) -> Unit) {
        mediaManager.startCameraStream { success ->
            if (success) onCameraStarted?.invoke()
            onResult(success)
        }
    }

    override fun stopCamera() {
        mediaManager.stopCameraStream()
        onCameraStopped?.invoke()
    }

    override fun getDeviceState(): JsonObject {
        return buildJsonObject {
            put("connected", connectedDevice != null)
            put("battery", deviceState?.batteryPercentage ?: 0)
            put("cameraActive", deviceState?.isStreaming ?: false)
            put("rssi", deviceState?.rssi ?: -100)
        }
    }
}

