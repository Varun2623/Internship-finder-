package com.example.pulseguard.model

data class User(
    val userId: Int = 0,
    val fullName: String = "",
    val email: String = "",
    val college: String = "",
    val branch: String = "",
    val yearOfStudy: Int = 1,
    val createdAt: Long = System.currentTimeMillis()
)
