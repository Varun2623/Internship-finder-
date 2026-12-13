package com.example.pulseguard.api

import com.example.pulseguard.model.Internship
import retrofit2.http.GET
import retrofit2.http.Query

interface InternshipApiService {
    @GET("internships")
    suspend fun getInternships(
        @Query("role") role: String? = null,
        @Query("location") location: String? = null
    ): List<Internship>
}
