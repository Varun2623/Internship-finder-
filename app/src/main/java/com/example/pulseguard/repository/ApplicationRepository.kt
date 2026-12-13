package com.example.pulseguard.repository

import com.example.pulseguard.model.InternshipApplication
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

class ApplicationRepository {
    private val _applications = MutableStateFlow<List<InternshipApplication>>(emptyList())
    val applications: StateFlow<List<InternshipApplication>> = _applications.asStateFlow()

    fun applyForInternship(application: InternshipApplication) {
        val currentList = _applications.value.toMutableList()
        currentList.add(application.copy(id = System.currentTimeMillis().toString()))
        _applications.value = currentList
    }

    fun updateApplicationStatus(applicationId: String, newStatus: String) {
        val currentList = _applications.value.map {
            if (it.id == applicationId) it.copy(status = newStatus) else it
        }
        _applications.value = currentList
    }
}
