package com.example.nativewrapper.ui

import android.app.Activity
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Menu
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.lifecycle.viewModelScope
import com.example.nativewrapper.bridge.NativeBridge
import com.example.nativewrapper.media.MediaManager
import com.example.nativewrapper.wearables.WearablesViewModel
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
    var url by remember { mutableStateOf("https://neuralsentry-demo.web.app") }
    val savedApps = remember { mutableStateListOf(
        "https://neuralsentry-demo.web.app",
        "http://192.168.1.5:3000", // Local Dev
        "https://my-other-ai-app.firebaseapp.com"
    ) }
    
    var showHub by remember { mutableStateOf(false) }
    var webView: WebView? by remember { mutableStateOf(null) }

    Box(modifier = Modifier.fillMaxSize().background(Void)) {
        Column(modifier = Modifier.fillMaxSize()) {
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
                
                Button(
                    onClick = { webView?.loadUrl(url) },
                    colors = ButtonDefaults.buttonColors(containerColor = Sun),
                    contentPadding = PaddingValues(horizontal = 12.dp)
                ) {
                    Text("LAUNCH", color = Color.Black, fontWeight = FontWeight.Bold, fontSize = 10.sp)
                }
            }

            // --- Diagnostic Ribbon ---
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(Slate800.copy(alpha = 0.8f))
                    .padding(horizontal = 12.dp, vertical = 4.dp),
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                DiagnosticItem("SDK", uiState.registrationState is RegistrationState.Registered)
                DiagnosticItem("GLASSES", uiState.hasActiveDevice)
                DiagnosticItem("STREAM", uiState.isStreaming)
            }

            // --- The WebView Bridge ---
            AndroidView(
                factory = { ctx ->
                    WebView(ctx).apply {
                        settings.javaScriptEnabled = true
                        settings.domStorageEnabled = true
                        settings.mediaPlaybackRequiresUserGesture = false
                        
                        if (activity != null) {
                            addJavascriptInterface(
                                NativeBridge(activity, this, viewModel, mediaManager, viewModel.viewModelScope),
                                "NativeBridge"
                            )
                        }
                        
                        webViewClient = object : WebViewClient() {
                            override fun onPageFinished(view: WebView?, url: String?) {
                                injectBridgeScript(view)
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
                    
                    savedApps.forEach { savedUrl ->
                        Surface(
                            onClick = { 
                                url = savedUrl
                                webView?.loadUrl(savedUrl)
                                showHub = false
                            },
                            color = if (url == savedUrl) Moon.copy(alpha = 0.1f) else Color.Transparent,
                            shape = RoundedCornerShape(8.dp)
                        ) {
                            Text(
                                text = savedUrl,
                                color = if (url == savedUrl) Moon else Color.White,
                                modifier = Modifier.padding(12.dp).fillMaxWidth(),
                                fontSize = 12.sp,
                                maxLines = 1
                            )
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
            register: function() { return this._call('startRegistration'); },
            startStream: function() { return this._call('toggleStreaming'); },
            takePhoto: function() { return this._call('takePhoto'); },
            getStatus: function() { 
                return Promise.all([
                    this._call('getRegistrationState'),
                    this._call('getStreamState')
                ]);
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
            }
        };
        console.log('Neural Bridge Injected');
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
