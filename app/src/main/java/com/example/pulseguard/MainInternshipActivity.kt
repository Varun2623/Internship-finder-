package com.example.pulseguard

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import com.example.pulseguard.api.InternshipApiService
import com.example.pulseguard.navigation.AppNavigation
import com.example.pulseguard.repository.AuthRepository
import com.example.pulseguard.repository.InternshipRepository
import com.example.pulseguard.viewmodel.AuthViewModel
import com.example.pulseguard.viewmodel.InternshipViewModel
import com.google.firebase.FirebaseApp
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FirebaseFirestore
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory

class MainInternshipActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // Manual Dependency Injection
        val retrofit = Retrofit.Builder()
            .baseUrl("https://api.example.com/")
            .addConverterFactory(GsonConverterFactory.create())
            .build()
        
        val apiService = retrofit.create(InternshipApiService::class.java)
        val firestore = try { FirebaseFirestore.getInstance() } catch (e: Exception) { null }
        val internshipRepository = InternshipRepository(apiService, firestore ?: FirebaseFirestore.getInstance())
        
        // Firebase Auth initialization (safely handled for mock mode)
        val firebaseAuth = try {
            FirebaseAuth.getInstance()
        } catch (e: Exception) {
            null
        }
        val authRepository = AuthRepository(firebaseAuth)
        
        val internshipViewModel = InternshipViewModel(internshipRepository)
        val authViewModel = AuthViewModel(authRepository)

        setContent {
            MaterialTheme {
                Surface(color = MaterialTheme.colorScheme.background) {
                    AppNavigation(internshipViewModel, authViewModel)
                }
            }
        }
    }
}
