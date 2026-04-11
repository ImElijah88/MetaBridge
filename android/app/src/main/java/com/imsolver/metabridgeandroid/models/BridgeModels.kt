package com.imsolver.metabridgeandroid.models

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonObject

/**
 * Represents a message sent from JavaScript to Native.
 */
@Serializable
data class BridgeRequest(
    val type: String,
    val id: String,
    val payload: JsonObject? = null
)

/**
 * Represents a response sent from Native back to JavaScript.
 */
@Serializable
data class BridgeResponse(
    val type: String = "response",
    val id: String,
    val success: Boolean,
    val payload: JsonObject? = null,
    val error: String? = null
)

/**
 * Represents an asynchronous event pushed from Native to JavaScript.
 */
@Serializable
data class BridgeEvent(
    val type: String,
    val payload: JsonObject? = null
)

/**
 * Normalized permission states for the web app.
 */
@Serializable
data class PermissionState(
    val android: String, // granted|denied|blocked|pending
    val metaRegistration: String, // registered|unregistered|pending|failed
    val metaCamera: String, // granted|denied|pending|unknown
    val metaAudio: String // granted|denied|pending|unknown
)

/**
 * Normalized audio state for the web app.
 */
@Serializable
data class AudioState(
    val currentOwner: String, // none|web|native|tts
    val focusGranted: Boolean,
    val route: String // speaker|bluetooth|headphones
)

/**
 * Remote App Registry Models
 */
@Serializable
data class RegistryApp(
    val name: String,
    val url: String,
    val icon: String? = null
)

@Serializable
data class AppRegistry(
    val apps: List<RegistryApp>
)
