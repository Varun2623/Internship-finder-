package com.example.pulseguard.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.example.pulseguard.model.InternshipApplication
import com.example.pulseguard.ui.InternshipCard
import com.example.pulseguard.viewmodel.AuthViewModel
import com.example.pulseguard.viewmodel.InternshipViewModel

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SearchScreen(
    viewModel: InternshipViewModel,
    authViewModel: AuthViewModel,
    onShowSnackbar: (String) -> Unit
) {
    var searchQuery by remember { mutableStateOf("") }
    val internships by viewModel.internships.collectAsState()
    val user by authViewModel.user.collectAsState()
    val filters = listOf("Remote", "Development", "Design", "Marketing", "Onsite")
    var selectedFilter by remember { mutableStateOf("") }

    Column(modifier = Modifier.fillMaxSize().padding(16.dp)) {
        OutlinedTextField(
            value = searchQuery,
            onValueChange = { searchQuery = it },
            modifier = Modifier.fillMaxWidth(),
            placeholder = { Text("Search roles, companies...") },
            leadingIcon = { Icon(Icons.Default.Search, contentDescription = null) },
            shape = MaterialTheme.shapes.medium
        )

        Spacer(modifier = Modifier.height(16.dp))

        LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            items(filters) { filter ->
                FilterChip(
                    selected = selectedFilter == filter,
                    onClick = { selectedFilter = if (selectedFilter == filter) "" else filter },
                    label = { Text(filter) }
                )
            }
        }

        Spacer(modifier = Modifier.height(16.dp))

        LazyColumn(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            val filteredList = internships.filter {
                (it.title.contains(searchQuery, ignoreCase = true) || it.company.contains(searchQuery, ignoreCase = true)) &&
                (selectedFilter.isEmpty() || it.location.contains(selectedFilter, ignoreCase = true) || it.role.contains(selectedFilter, ignoreCase = true))
            }
            items(filteredList) { internship ->
                InternshipCard(
                    internship = internship,
                    onApply = {
                        val application = InternshipApplication(
                            internshipId = internship.id,
                            internshipTitle = internship.title,
                            applicantEmail = user?.email ?: "anonymous@example.com",
                            applicantName = user?.displayName ?: "Anonymous User"
                        )
                        viewModel.applyForInternship(application) { success ->
                            if (success) {
                                onShowSnackbar("Applied successfully for ${internship.title}!")
                            } else {
                                onShowSnackbar("Failed to apply. Please try again.")
                            }
                        }
                    }
                )
            }
        }
    }
}
