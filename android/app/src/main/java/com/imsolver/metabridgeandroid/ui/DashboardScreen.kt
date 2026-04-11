package com.imsolver.metabridgeandroid.ui

import android.app.Activity
import android.webkit.WebChromeClient
import android.webkit.PermissionRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import com.imsolver.metabridgeandroid.MainActivity
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Menu
import androidx.compose.material.icons.filled.Settings
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.lifecycle.viewModelScope
import com.imsolver.metabridgeandroid.bridge.NativeBridge
import com.imsolver.metabridgeandroid.media.MediaManager
import com.imsolver.metabridgeandroid.wearables.WearablesViewModel
import com.imsolver.metabridgeandroid.config.AppConfig
import com.imsolver.metabridgeandroid.models.AppRegistry
import com.imsolver.metabridgeandroid.models.RegistryApp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.Json
import java.net.URL
import com.meta.wearable.dat.core.types.Permission
import com.meta.wearable.dat.core.types.PermissionStatus
import com.meta.wearable.dat.core.types.RegistrationState

val Void = Color(0xFF030712)
val Moon = Color(0xFF22D3EE)
val Sun = Color(0xFFFACC15)
val Cyan = Color(0xFF22D3EE)
val Slate800 = Color(0xFF1E293B)

@Composable
fun DashboardScreen(
    viewModel: WearablesViewModel,
    mediaManager: MediaManager,
    onRequestWearablesPermission: suspend (Permission) -> PermissionStatus
) {
    val uiState by viewModel.uiState.collectAsState()
    val context = LocalContext.current
    val activity = context as? Activity
    
    // App Hub State
    var url by remember { mutableStateOf(AppConfig.HOSTED_URL) }
    val savedApps = remember { mutableStateListOf<RegistryApp>() }
    
    // Fetch Remote Registry
    LaunchedEffect(Unit) {
        viewModel.viewModelScope.launch(Dispatchers.IO) {
            try {
                val jsonString = URL(AppConfig.REGISTRY_URL).readText()
                val registry = Json { ignoreUnknownKeys = true }.decodeFromString<AppRegistry>(jsonString)
                withContext(Dispatchers.Main) {
                    savedApps.clear()
                    savedApps.addAll(registry.apps)
                }
            } catch (e: Exception) {
                // Fallback to default if registry fails
                withContext(Dispatchers.Main) {
                    if (savedApps.isEmpty()) {
                        savedApps.add(RegistryApp("Default App", AppConfig.HOSTED_URL))
                    }
                }
            }
        }
    }
    
    var showHub by remember { mutableStateOf(false) }
    var webView: WebView? by remember { mutableStateOf(null) }
    var autoGrantPermissions by remember { mutableStateOf(false) }

    // Sync autoGrant state with manager
    LaunchedEffect(autoGrantPermissions) {
        (activity as? MainActivity)?.webViewPermissionManager?.autoGrant = autoGrantPermissions
    }

    Box(modifier = Modifier.fillMaxSize().background(Void)) {
        Column(modifier = Modifier.fillMaxSize()) {
            // --- Big Status Banner (Dumb Proof) ---
            val overallReady = uiState.registrationState is RegistrationState.Registered && uiState.hasActiveDevice
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(60.dp)
                    .background(if (overallReady) Color(0xFF059669) else Color(0xFFDC2626)),
                contentAlignment = Alignment.Center
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(
                        imageVector = if (overallReady) Icons.Default.Menu else Icons.Default.Settings,
                        contentDescription = null,
                        tint = Color.White,
                        modifier = Modifier.size(24.dp)
                    )
                    Spacer(modifier = Modifier.width(12.dp))
                    Text(
                        text = if (overallReady) "SYSTEM READY" else "SYSTEM NOT READY",
                        color = Color.White,
                        fontSize = 18.sp,
                        fontWeight = FontWeight.Black,
                        letterSpacing = 2.sp
                    )
                }
            }

            // --- Top Control Bar ---
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(Color.Black)
                    .padding(8.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                IconButton(onClick = { showHub = !showHub }) {
                    Icon(
                        imageVector = if (showHub) Icons.Default.Close else Icons.Default.Menu,
                        contentDescription = "Hub",
                        tint = Moon
                    )
                }
                
                TextField(
                    value = url,
                    onValueChange = { url = it },
                    modifier = Modifier.weight(1f),
                    textStyle = androidx.compose.ui.text.TextStyle(fontSize = 12.sp),
                    colors = TextFieldDefaults.colors(
                        unfocusedContainerColor = Color.DarkGray.copy(alpha = 0.3f),
                        focusedContainerColor = Color.DarkGray.copy(alpha = 0.5f),
                        unfocusedTextColor = Color.White,
                        focusedTextColor = Color.White
                    ),
                    placeholder = { Text("App URL", color = Color.Gray, fontSize = 12.sp) }
                )
                
                Spacer(modifier = Modifier.width(8.dp))

                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Switch(
                        checked = autoGrantPermissions,
                        onCheckedChange = { autoGrantPermissions = it },
                        modifier = Modifier.scale(0.6f),
                        colors = SwitchDefaults.colors(checkedThumbColor = Sun)
                    )
                    Text("AUTO", color = Color.Gray, fontSize = 8.sp, fontWeight = FontWeight.Bold)
                }

                Spacer(modifier = Modifier.width(8.dp))
                
                Button(
                    onClick = { webView?.loadUrl(url) },
                    colors = ButtonDefaults.buttonColors(containerColor = Sun),
                    contentPadding = PaddingValues(horizontal = 12.dp)
                ) {
                    Text("LAUNCH", color = Color.Black, fontWeight = FontWeight.Bold, fontSize = 10.sp)
                }
            }

            // --- Diagnostic Ribbon (Dumb Proof) ---
            Surface(
                modifier = Modifier.fillMaxWidth(),
                color = Slate800,
                tonalElevation = 4.dp
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    horizontalArrangement = Arrangement.SpaceEvenly,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    BigDiagnosticItem("SDK", uiState.registrationState is RegistrationState.Registered)
                    BigDiagnosticItem("GLASSES", uiState.hasActiveDevice)
                    BigDiagnosticItem("STREAM", uiState.isStreaming)
                }
            }

            // --- The WebView Bridge ---
            AndroidView(
                factory = { ctx ->
                    WebView(ctx).apply {
                        settings.javaScriptEnabled = true
                        settings.domStorageEnabled = true
                        settings.mediaPlaybackRequiresUserGesture = false
                        
                        if (activity is MainActivity) {
                            val bridge = NativeBridge(activity, this, viewModel, mediaManager, viewModel.viewModelScope)
                            activity.bridge = bridge
                            addJavascriptInterface(bridge, "NativeBridge")
                        }
                        
                        webViewClient = object : WebViewClient() {
                            override fun onPageFinished(view: WebView?, url: String?) {
                                injectBridgeScript(view)
                            }
                        }

                        webChromeClient = object : WebChromeClient() {
                            override fun onPermissionRequest(request: PermissionRequest) {
                                (activity as? MainActivity)?.webViewPermissionManager?.handleRequest(request)
                            }

                            override fun onPermissionRequestCanceled(request: PermissionRequest?) {
                                (activity as? MainActivity)?.webViewPermissionManager?.handleRequestCanceled(request)
                            }
                        }
                        
                        loadUrl(url)
                        webView = this
                    }
                },
                modifier = Modifier.weight(1f)
            )
        }

        // --- App Hub Overlay (The Switcher) ---
        if (showHub) {
            Surface(
                modifier = Modifier
                    .fillMaxHeight()
                    .width(280.dp)
                    .align(Alignment.CenterStart),
                color = Void.copy(alpha = 0.95f),
                tonalElevation = 8.dp
            ) {
                Column(modifier = Modifier.padding(24.dp)) {
                    Text("NEURAL HUB", color = Moon, fontWeight = FontWeight.Black, letterSpacing = 2.sp)
                    Spacer(modifier = Modifier.height(24.dp))
                    
                    Text("SAVED APPS", color = Color.Gray, fontSize = 10.sp)
                    Spacer(modifier = Modifier.height(12.dp))
                    
                    savedApps.forEach { app ->
                        Surface(
                            onClick = { 
                                url = app.url
                                webView?.loadUrl(app.url)
                                showHub = false
                            },
                            color = if (url == app.url) Moon.copy(alpha = 0.1f) else Color.Transparent,
                            shape = RoundedCornerShape(8.dp)
                        ) {
                            Column(modifier = Modifier.padding(12.dp).fillMaxWidth()) {
                                Text(
                                    text = app.name,
                                    color = if (url == app.url) Moon else Color.White,
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.Bold
                                )
                                Text(
                                    text = app.url,
                                    color = Color.Gray,
                                    fontSize = 8.sp,
                                    maxLines = 1
                                )
                            }
                        }
                        Spacer(modifier = Modifier.height(4.dp))
                    }
                    
                    Spacer(modifier = Modifier.weight(1f))
                    
                    // SDK Actions
                    Button(
                        onClick = { activity?.let { viewModel.startRegistration(it) } },
                        modifier = Modifier.fillMaxWidth(),
                        colors = ButtonDefaults.buttonColors(containerColor = Slate800)
                    ) {
                        Text("RE-PAIR SDK", fontSize = 10.sp)
                    }
                }
            }
        }
    }
}

@Composable
fun BigDiagnosticItem(label: String, active: Boolean) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Box(
            modifier = Modifier
                .size(12.dp)
                .background(if (active) Color.Green else Color.Red, shape = CircleShape)
        )
        Spacer(modifier = Modifier.height(4.dp))
        Text(
            text = label,
            color = if (active) Color.White else Color.Gray,
            fontSize = 10.sp,
            fontWeight = FontWeight.Black
        )
        Text(
            text = if (active) "OK" else "OFF",
            color = if (active) Color.Green.copy(alpha = 0.7f) else Color.Red.copy(alpha = 0.7f),
            fontSize = 8.sp,
            fontWeight = FontWeight.Bold
        )
    }
}

@Composable
fun DiagnosticItem(label: String, active: Boolean) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Box(
            modifier = Modifier
                .size(6.dp)
                .background(if (active) Color.Green else Color.Red, shape = CircleShape)
        )
        Spacer(modifier = Modifier.width(4.dp))
        Text(label, color = if (active) Color.White else Color.Gray, fontSize = 9.sp, fontWeight = FontWeight.Bold)
    }
}

private fun injectBridgeScript(view: WebView?) {
    val bridgeJs = """
        window.meta = {
            _callbacks: {},
            _listeners: {},
            register: function() { return this._call('startRegistration'); },
            startStream: function() { return this._call('toggleStreaming'); },
            takePhoto: function() { return this._call('takePhoto'); },
            
            // Advanced Creative Integration
            analyze: function(prompt) { return this._call('analyzeImage', { prompt }); },
            speak: function(text) { return this._call('speak', { text }); },
            startAudio: function() { return this._call('startAudioSession'); },
            stopAudio: function() { return this._call('stopAudioSession'); },
            
            // App Hub & API Integration
            registerApp: function(name, url) { return this._call('registerApp', { name, url }); },
            call: function(url, data) { return this._call('callFunction', { url, data }); },
            toggleAutoGrant: function(enabled) { return this._call('toggleAutoGrant', { enabled }); },
            
            getStatus: function() { 
                return Promise.all([
                    this._call('getRegistrationState'),
                    this._call('getStreamState')
                ]);
            },
            on: function(event, callback) {
                if (!this._listeners[event]) this._listeners[event] = [];
                this._listeners[event].push(callback);
            },
            _call: function(type, payload) {
                return new Promise((resolve, reject) => {
                    const id = Math.random().toString(36).substring(7);
                    this._callbacks[id] = { resolve, reject };
                    window.NativeBridge.postMessage(JSON.stringify({ id, type, payload }));
                });
            },
            _receive: function(response) {
                const callback = this._callbacks[response.id];
                if (callback) {
                    if (response.success) callback.resolve(response.payload);
                    else callback.reject(response.error);
                    delete this._callbacks[response.id];
                }
            },
            _emit: function(event) {
                const listeners = this._listeners[event.type];
                if (listeners) {
                    listeners.forEach(cb => cb(event.payload));
                }
            }
        };
        console.log('Neural Bridge v2 Injected');
    """.trimIndent()
    view?.evaluateJavascript(bridgeJs, null)
}

@Composable
fun StatusIndicator(label: String, status: String, isActive: Boolean) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Box(
            modifier = Modifier
                .size(8.dp)
                .background(if (isActive) Color.Green else Color.Red, shape = CircleShape)
        )
        Spacer(modifier = Modifier.width(4.dp))
        Text("$label: $status", color = Color.LightGray, fontSize = 10.sp)
    }
}
