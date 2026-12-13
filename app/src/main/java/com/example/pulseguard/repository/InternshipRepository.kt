package com.example.pulseguard.repository

import com.example.pulseguard.api.InternshipApiService
import com.example.pulseguard.model.Internship
import com.example.pulseguard.model.InternshipApplication
import com.google.firebase.firestore.FirebaseFirestore
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.callbackFlow
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.tasks.await

class InternshipRepository(
    private val apiService: InternshipApiService,
    private val firestore: FirebaseFirestore
) {

    fun fetchInternships(): Flow<List<Internship>> = callbackFlow {
        val subscription = firestore.collection("internships")
            .addSnapshotListener { snapshot, error ->
                if (error != null) {
                    close(error)
                    return@addSnapshotListener
                }
                if (snapshot != null) {
                    val internships = snapshot.toObjects(Internship::class.java)
                    trySend(internships)
                }
            }
        awaitClose { subscription.remove() }
    }

    suspend fun applyForInternship(application: InternshipApplication): Result<Unit> = try {
        firestore.collection("applications")
            .document(application.id.ifEmpty { firestore.collection("applications").document().id })
            .set(application)
            .await()
        Result.success(Unit)
    } catch (e: Exception) {
        Result.failure(e)
    }

    suspend fun addInternship(internship: Internship): Result<Unit> = try {
        val docRef = if (internship.id.isEmpty()) {
            firestore.collection("internships").document()
        } else {
            firestore.collection("internships").document(internship.id)
        }
        val finalInternship = internship.copy(id = docRef.id)
        docRef.set(finalInternship).await()
        Result.success(Unit)
    } catch (e: Exception) {
        Result.failure(e)
    }
}
