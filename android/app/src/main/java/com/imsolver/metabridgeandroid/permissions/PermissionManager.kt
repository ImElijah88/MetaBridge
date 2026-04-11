package com.imsolver.metabridgeandroid.permissions

import android.Manifest
import android.app.Activity
import android.content.pm.PackageManager
import android.os.Build
import android.util.Log
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import com.imsolver.metabridgeandroid.config.AppConfig
import com.imsolver.metabridgeandroid.models.PermissionState
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put

class PermissionManager(private val activity: Activity) {

    private var metaRegistrationStatus = "unregistered"
    private var metaCameraStatus = "unknown"
    private var metaAudioStatus = "unknown"

    companion object {
        const val ANDROID_PERMISSION_REQUEST_CODE = 1001
        
        val REQUIRED_PERMISSIONS = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            arrayOf(
                Manifest.permission.CAMERA,
                Manifest.permission.RECORD_AUDIO,
                Manifest.permission.BLUETOOTH_CONNECT,
                Manifest.permission.BLUETOOTH_SCAN,
                Manifest.permission.BLUETOOTH_ADVERTISE
            )
        } else {
            arrayOf(
                Manifest.permission.CAMERA,
                Manifest.permission.RECORD_AUDIO,
                Manifest.permission.BLUETOOTH,
                Manifest.permission.BLUETOOTH_ADMIN,
                Manifest.permission.ACCESS_FINE_LOCATION
            )
        }
    }

    fun getPermissionState(): PermissionState {
        return PermissionState(
            android = getAndroidPermissionStatus(),
            metaRegistration = metaRegistrationStatus,
            metaCamera = metaCameraStatus,
            metaAudio = metaAudioStatus
        )
    }

    private fun getAndroidPermissionStatus(): String {
        val allGranted = REQUIRED_PERMISSIONS.all {
            ContextCompat.checkSelfPermission(activity, it) == PackageManager.PERMISSION_GRANTED
        }
        return if (allGranted) "granted" else "denied"
    }

    fun requestAndroidPermissions(onResult: (Boolean) -> Unit) {
        if (getAndroidPermissionStatus() == "granted") {
            onResult(true)
            return
        }
        
        ActivityCompat.requestPermissions(
            activity,
            REQUIRED_PERMISSIONS,
            ANDROID_PERMISSION_REQUEST_CODE
        )
    }

    /**
     * Meta Wearables Registration and Approval Flow.
     * This launches the Meta AI app for user approval.
     */
    fun requestMetaPermissions(onResult: (Boolean) -> Unit) {
        Log.d("PermissionManager", "Starting Meta Wearables registration flow...")
        metaRegistrationStatus = "pending"
        
        if (AppConfig.DEV_MODE) {
            Log.d("PermissionManager", "DEV_MODE: Simulating Meta approval...")
            // Simulate async approval
            activity.window.decorView.postDelayed({
                handleMetaApprovalResult(true)
                onResult(true)
            }, 1500)
            return
        }

        // TODO: Meta SDK Registration Start
        // 1. Initialize Meta DeviceAccess SDK
        // 2. Call DeviceAccess.registerApp()
        // 3. This typically triggers a deep link to the Meta AI app for user approval.
        
        // Example (Pseudocode):
        // MetaSDK.register(activity, "YOUR_APP_ID", object : MetaCallback {
        //    override fun onApprovalRequired(intent: Intent) {
        //        activity.startActivityForResult(intent, META_APPROVAL_REQUEST_CODE)
        //    }
        // })
    }

    /**
     * Handle the result returned from the Meta AI app approval flow.
     */
    fun handleMetaApprovalResult(success: Boolean) {
        metaRegistrationStatus = if (success) "registered" else "failed"
        if (success) {
            // TODO: Check specific device capabilities granted by user
            // These are often returned in the Meta SDK callback or checked via SDK status
            metaCameraStatus = "granted"
            metaAudioStatus = "granted"
        } else {
            metaCameraStatus = "denied"
            metaAudioStatus = "denied"
        }
        Log.d("PermissionManager", "Meta Registration Result: $metaRegistrationStatus")
    }

    /**
     * WebView Media Permission Handling.
     * Called when the hosted web app requests camera/mic via navigator.mediaDevices.
     */
    fun handleWebViewPermissionRequest(request: android.webkit.PermissionRequest) {
        val resources = request.resources
        val grantedResources = mutableListOf<String>()

        for (resource in resources) {
            when (resource) {
                android.webkit.PermissionRequest.RESOURCE_VIDEO_CAPTURE -> {
                    if (ContextCompat.checkSelfPermission(activity, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
                        grantedResources.add(resource)
                    }
                }
                android.webkit.PermissionRequest.RESOURCE_AUDIO_CAPTURE -> {
                    if (ContextCompat.checkSelfPermission(activity, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
                        grantedResources.add(resource)
                    }
                }
            }
        }

        if (grantedResources.isNotEmpty()) {
            request.grant(grantedResources.toTypedArray())
        } else {
            request.deny()
        }
    }
}
