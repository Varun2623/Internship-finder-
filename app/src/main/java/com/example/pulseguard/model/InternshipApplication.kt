package com.example.pulseguard.model

data class InternshipApplication(
    val id: String = "",
    val internshipId: String = "",
    val internshipTitle: String = "",
    val applicantEmail: String = "",
    val applicantName: String = "",
    val status: String = "Pending", // Pending, Reviewed, Accepted, Rejected
    val timestamp: Long = System.currentTimeMillis()
)
