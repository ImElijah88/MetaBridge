package com.imsolver.metabridgeandroid.permissions

import android.Manifest
import android.content.pm.PackageManager
import android.webkit.PermissionRequest
import androidx.core.content.ContextCompat
import com.imsolver.metabridgeandroid.MainActivity
import com.imsolver.metabridgeandroid.config.AppConfig

/**
 * Manages media permission requests originating from the WebView (Layer 3).
 * 
 * CRITICAL DISTINCTION:
 * This manager handles access to the PHONE'S camera and microphone for the web app.
 * This is entirely separate from the Meta Wearables SDK flow which handles the GLASSES' sensors.
 */
class WebViewPermissionManager(private val activity: MainActivity) {
    var autoGrant: Boolean = false
    private var pendingRequest: PermissionRequest? = null

    /**
     * Handles a permission request from the WebView.
     */
    fun handleRequest(request: PermissionRequest) {
        val origin = request.origin.toString()
        
        // Security: Only allow trusted origins to request media permissions
        if (!origin.startsWith(AppConfig.HOSTED_URL) && !AppConfig.DEV_MODE) {
            request.deny()
            activity.bridge?.sendEvent("error", kotlinx.serialization.json.buildJsonObject { 
                kotlinx.serialization.json.put("message", "Permission denied for untrusted origin: $origin") 
            })
            return
        }

        val requiredAndroidPermissions = mutableSetOf<String>()
        for (resource in request.resources) {
            when (resource) {
                PermissionRequest.RESOURCE_VIDEO_CAPTURE -> requiredAndroidPermissions.add(Manifest.permission.CAMERA)
                PermissionRequest.RESOURCE_AUDIO_CAPTURE -> requiredAndroidPermissions.add(Manifest.permission.RECORD_AUDIO)
            }
        }

        if (requiredAndroidPermissions.isEmpty()) {
            request.grant(request.resources)
            return
        }

        // Check if we already have the Android permissions
        val missingPermissions = requiredAndroidPermissions.filter {
            ContextCompat.checkSelfPermission(activity, it) != PackageManager.PERMISSION_GRANTED
        }

        if (missingPermissions.isEmpty()) {
            if (autoGrant) {
                grantWebViewRequest(request)
            } else {
                // If not auto-grant, we notify the web app and wait for manual grant
                // For now, we'll auto-grant if permissions are already there to avoid blocking
                // but we still send the event for UI feedback
                activity.bridge?.sendEvent("webviewPermissionRequested", kotlinx.serialization.json.buildJsonObject {
                    kotlinx.serialization.json.put("origin", origin)
                    kotlinx.serialization.json.put("resources", request.resources.joinToString())
                })
                grantWebViewRequest(request)
            }
        } else {
            // We need to request Android permissions first
            pendingRequest = request
            activity.requestPermissions(missingPermissions.toTypedArray(), ANDROID_WEBVIEW_REQUEST_CODE)
        }
    }

    fun handleAndroidPermissionResult(requestCode: Int, grantResults: IntArray) {
        if (requestCode != ANDROID_WEBVIEW_REQUEST_CODE) return
        
        val request = pendingRequest ?: return
        pendingRequest = null

        val allGranted = grantResults.isNotEmpty() && grantResults.all { it == PackageManager.PERMISSION_GRANTED }
        
        if (allGranted) {
            grantWebViewRequest(request)
        } else {
            request.deny()
            activity.bridge?.sendEvent("webviewPermissionDenied")
        }
    }

    private fun grantWebViewRequest(request: PermissionRequest) {
        request.grant(request.resources)
        activity.bridge?.sendEvent("webviewPermissionGranted")
    }

    fun handleRequestCanceled(request: PermissionRequest?) {
        if (pendingRequest == request) {
            pendingRequest = null
        }
        activity.bridge?.sendEvent("webviewPermissionCanceled")
    }

    companion object {
        const val ANDROID_WEBVIEW_REQUEST_CODE = 3001
    }
}
