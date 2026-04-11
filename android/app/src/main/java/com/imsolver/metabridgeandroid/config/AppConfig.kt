package com.imsolver.metabridgeandroid.config

object AppConfig {
    /**
     * The hosted web app URL to load in the WebView.
     */
    const val HOSTED_URL = "https://myapp.web.app"

    /**
     * The trusted origin for the JavaScript bridge.
     * Bridge messages will only be processed if they originate from this domain.
     */
    const val TRUSTED_ORIGIN = "myapp.web.app"

    /**
     * The name of the JavaScript interface exposed to the WebView.
     */
    const val JS_INTERFACE_NAME = "AndroidNative"

    /**
     * Development mode flag. If true, some Meta SDK flows might be bypassed or simulated.
     */
    const val DEV_MODE = true

    /**
     * Gemini API Key for AI features.
     */
    const val GEMINI_API_KEY = "YOUR_GEMINI_API_KEY"

    /**
     * The URL of the remote app registry (JSON).
     * This allows dynamic updates to the App Hub without rebuilding the APK.
     */
    const val REGISTRY_URL = "https://myapp.web.app/registry.json"
}
