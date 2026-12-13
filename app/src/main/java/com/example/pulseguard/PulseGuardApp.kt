package com.example.pulseguard

import android.app.Application
import com.google.firebase.FirebaseApp

class PulseGuardApp : Application() {
    override fun onCreate() {
        super.onCreate()
        // Firebase initialization disabled due to invalid API key
        /*
        try {
            FirebaseApp.initializeApp(this)
        } catch (e: Exception) {
            e.printStackTrace()
        }
        */
    }
}
