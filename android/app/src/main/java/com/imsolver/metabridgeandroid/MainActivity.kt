package com.imsolver.metabridgeandroid

import android.Manifest
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts.RequestMultiplePermissions
import androidx.activity.viewModels
import com.imsolver.metabridgeandroid.bridge.NativeBridge
import com.imsolver.metabridgeandroid.media.MediaManager
import com.imsolver.metabridgeandroid.permissions.WebViewPermissionManager
import com.imsolver.metabridgeandroid.ui.DashboardScreen
import com.imsolver.metabridgeandroid.wearables.WearablesViewModel
import com.meta.wearable.dat.core.Wearables
import com.meta.wearable.dat.core.types.Permission
import com.meta.wearable.dat.core.types.PermissionStatus
import kotlin.coroutines.resume
import kotlinx.coroutines.CancellableContinuation
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock

class MainActivity : ComponentActivity() {

    companion object {
        val ANDROID_PERMISSIONS = arrayOf(
            Manifest.permission.BLUETOOTH,
            Manifest.permission.BLUETOOTH_CONNECT,
            Manifest.permission.BLUETOOTH_SCAN,
            Manifest.permission.INTERNET,
            Manifest.permission.CAMERA,
            Manifest.permission.RECORD_AUDIO
        )
    }

    private val wearablesViewModel: WearablesViewModel by viewModels()
    private lateinit var mediaManager: MediaManager
    var bridge: NativeBridge? = null
    lateinit var webViewPermissionManager: WebViewPermissionManager

    private val androidPermissionLauncher =
        registerForActivityResult(RequestMultiplePermissions()) { results ->
            val allGranted = results.values.all { it }
            if (allGranted) {
                // Initialize SDK if not already done
                Wearables.initialize(this)
            }
        }

    private var permissionContinuation: CancellableContinuation<PermissionStatus>? = null
    private val permissionMutex = Mutex()

    private val wearablesPermissionLauncher =
        registerForActivityResult(Wearables.RequestPermissionContract()) { result ->
            val status = result.getOrDefault(PermissionStatus.Denied)
            permissionContinuation?.resume(status)
            permissionContinuation = null
        }

    suspend fun requestWearablesPermission(permission: Permission): PermissionStatus {
        return permissionMutex.withLock {
            suspendCancellableCoroutine { continuation ->
                permissionContinuation = continuation
                continuation.invokeOnCancellation { permissionContinuation = null }
                wearablesPermissionLauncher.launch(permission)
            }
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        mediaManager = MediaManager(this)
        webViewPermissionManager = WebViewPermissionManager(this)
        
        setContent {
            DashboardScreen(
                viewModel = wearablesViewModel,
                mediaManager = mediaManager,
                onRequestWearablesPermission = ::requestWearablesPermission
            )
        }
    }

    override fun onStart() {
        super.onStart()
        androidPermissionLauncher.launch(ANDROID_PERMISSIONS)
    }

    override fun onRequestPermissionsResult(
        requestCode: Int,
        permissions: Array<out String>,
        grantResults: IntArray
    ) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        webViewPermissionManager.handleAndroidPermissionResult(requestCode, grantResults)
    }
}


