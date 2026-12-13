package com.example.pulseguard.model

data class Internship(
    val id: String = "",
    val title: String = "",
    val company: String = "",
    val location: String = "",
    val stipend: String = "",
    val duration: String = "",
    val role: String = "",
    val description: String = "",
    val eligibility: String = "",
    val isRemote: Boolean = false,
    val postedDate: Long = System.currentTimeMillis(),
    val logoUrl: String = ""
)
