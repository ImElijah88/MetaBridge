package com.imsolver.metabridgeandroid

import android.app.Application
import com.meta.wearable.dat.core.Wearables

class NeuralSentryApp : Application() {
    override fun onCreate() {
        super.onCreate()
        // Initialize the Meta Wearables Device Access Toolkit
        // This is required before using any Wearables APIs
        Wearables.initialize(this)
    }
}
