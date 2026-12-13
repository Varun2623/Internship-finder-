package com.example.pulseguard.viewmodel

import androidx.lifecycle.ViewModel
import com.example.pulseguard.model.InternshipApplication
import com.example.pulseguard.repository.ApplicationRepository
import kotlinx.coroutines.flow.StateFlow

class ApplicationViewModel(private val repository: ApplicationRepository) : ViewModel() {
    val applications: StateFlow<List<InternshipApplication>> = repository.applications

    fun applyForInternship(internshipId: String, title: String, email: String, name: String) {
        val application = InternshipApplication(
            internshipId = internshipId,
            internshipTitle = title,
            applicantEmail = email,
            applicantName = name
        )
        repository.applyForInternship(application)
    }

    fun updateStatus(applicationId: String, status: String) {
        repository.updateApplicationStatus(applicationId, status)
    }
}
