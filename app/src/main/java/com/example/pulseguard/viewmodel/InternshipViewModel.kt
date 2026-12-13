package com.example.pulseguard.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.pulseguard.model.Internship
import com.example.pulseguard.model.InternshipApplication
import com.example.pulseguard.repository.InternshipRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch

class InternshipViewModel(private val repository: InternshipRepository) : ViewModel() {

    private val _internships = MutableStateFlow<List<Internship>>(emptyList())
    val internships: StateFlow<List<Internship>> = _internships

    private val _isLoading = MutableStateFlow(false)
    val isLoading: StateFlow<Boolean> = _isLoading

    private val _isApplying = MutableStateFlow(false)
    val isApplying: StateFlow<Boolean> = _isApplying

    init {
        loadInternships()
    }

    fun loadInternships() {
        viewModelScope.launch {
            _isLoading.value = true
            repository.fetchInternships().collect { list ->
                _internships.value = list
                _isLoading.value = false
            }
        }
    }

    fun applyForInternship(application: InternshipApplication, onResult: (Boolean) -> Unit) {
        viewModelScope.launch {
            _isApplying.value = true
            val result = repository.applyForInternship(application)
            onResult(result.isSuccess)
            _isApplying.value = false
        }
    }

    fun addInternship(internship: Internship, onResult: (Boolean) -> Unit) {
        viewModelScope.launch {
            _isLoading.value = true
            val result = repository.addInternship(internship)
            onResult(result.isSuccess)
            _isLoading.value = false
        }
    }
}
