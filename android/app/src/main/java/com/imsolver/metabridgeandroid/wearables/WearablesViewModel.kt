package com.imsolver.metabridgeandroid.wearables

import android.app.Activity
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.meta.wearable.dat.core.Wearables
import com.meta.wearable.dat.core.selectors.AutoDeviceSelector
import com.meta.wearable.dat.core.selectors.DeviceSelector
import com.meta.wearable.dat.core.types.DeviceIdentifier
import com.meta.wearable.dat.core.types.Permission
import com.meta.wearable.dat.core.types.PermissionStatus
import com.meta.wearable.dat.core.types.RegistrationState
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

import com.meta.wearable.dat.camera.StreamSession
import com.meta.wearable.dat.camera.startStreamSession
import com.meta.wearable.dat.camera.types.StreamConfiguration
import com.meta.wearable.dat.camera.types.StreamSessionState
import com.meta.wearable.dat.camera.types.VideoQuality
import kotlinx.coroutines.Job
import android.util.Log

data class WearableUiState(
    val registrationState: RegistrationState = RegistrationState.Unregistered,
    val hasActiveDevice: Boolean = false,
    val devices: Set<DeviceIdentifier> = emptySet(),
    val isStreaming: Boolean = false,
    val streamSessionState: StreamSessionState = StreamSessionState.STOPPED,
    val error: String? = null
)

class WearablesViewModel : ViewModel() {
    private val _uiState = MutableStateFlow(WearableUiState())
    val uiState: StateFlow<WearableUiState> = _uiState.asStateFlow()

    private val deviceSelector: DeviceSelector = AutoDeviceSelector()
    private var streamSession: StreamSession? = null
    private var sessionStateJob: Job? = null

    init {
        startMonitoring()
    }

    private fun startMonitoring() {
        // Monitor registration state
        viewModelScope.launch {
            Wearables.registrationState.collect { state ->
                _uiState.update { it.copy(registrationState = state) }
            }
        }

        // Monitor active device
        viewModelScope.launch {
            deviceSelector.activeDevice(Wearables.devices).collect { device ->
                _uiState.update { it.copy(hasActiveDevice = device != null) }
            }
        }

        // Monitor all devices
        viewModelScope.launch {
            Wearables.devices.collect { devices ->
                _uiState.update { it.copy(devices = devices) }
            }
        }
    }

    fun startRegistration(activity: Activity) {
        Wearables.startRegistration(activity)
    }

    fun startUnregistration(activity: Activity) {
        Wearables.startUnregistration(activity)
    }

    fun toggleStreaming(activity: Activity, onRequestPermission: suspend (Permission) -> PermissionStatus) {
        viewModelScope.launch {
            if (_uiState.value.isStreaming) {
                stopStream()
            } else {
                val status = Wearables.checkPermissionStatus(Permission.CAMERA).getOrNull()
                if (status == PermissionStatus.Granted) {
                    startStream(activity)
                } else {
                    val requestedStatus = onRequestPermission(Permission.CAMERA)
                    if (requestedStatus == PermissionStatus.Granted) {
                        startStream(activity)
                    } else {
                        _uiState.update { it.copy(error = "Camera permission denied") }
                    }
                }
            }
        }
    }

    private fun startStream(activity: Activity) {
        try {
            streamSession = Wearables.startStreamSession(
                activity.application,
                deviceSelector,
                StreamConfiguration(VideoQuality.MEDIUM, 24)
            )
            
            sessionStateJob = viewModelScope.launch {
                streamSession?.state?.collect { state ->
                    _uiState.update { 
                        it.copy(
                            streamSessionState = state,
                            isStreaming = state == StreamSessionState.STREAMING || state == StreamSessionState.STARTED
                        )
                    }
                    if (state == StreamSessionState.STOPPED) {
                        stopStream()
                    }
                }
            }
        } catch (e: Exception) {
            _uiState.update { it.copy(error = "Failed to start stream: ${e.message}") }
        }
    }

    private fun stopStream() {
        streamSession?.close()
        streamSession = null
        sessionStateJob?.cancel()
        sessionStateJob = null
        _uiState.update { it.copy(isStreaming = false, streamSessionState = StreamSessionState.STOPPED) }
    }

    fun clearError() {
        _uiState.update { it.copy(error = null) }
    }

    override fun onCleared() {
        super.onCleared()
        stopStream()
    }
}

