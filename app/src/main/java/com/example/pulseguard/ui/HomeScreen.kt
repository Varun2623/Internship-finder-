package com.example.pulseguard.ui

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.pulseguard.model.Internship
import com.example.pulseguard.model.InternshipApplication
import com.example.pulseguard.viewmodel.AuthViewModel
import com.example.pulseguard.viewmodel.InternshipViewModel
import kotlinx.coroutines.launch

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HomeScreen(
    viewModel: InternshipViewModel,
    authViewModel: AuthViewModel,
    onShowSnackbar: (String) -> Unit
) {
    val internships by viewModel.internships.collectAsState()
    val isLoading by viewModel.isLoading.collectAsState()
    val user by authViewModel.user.collectAsState()
    val scope = rememberCoroutineScope()

    Box(modifier = Modifier.fillMaxSize()) {
        if (isLoading) {
            CircularProgressIndicator(modifier = Modifier.align(Alignment.Center))
        } else {
            LazyColumn(
                contentPadding = PaddingValues(16.dp),
                verticalArrangement = Arrangement.spacedBy(16.dp)
            ) {
                item {
                    Text(
                        text = "Recommended for You",
                        fontSize = 20.sp,
                        fontWeight = FontWeight.Bold,
                        modifier = Modifier.padding(bottom = 8.dp)
                    )
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        items(internships.take(4)) { internship ->
                            RecommendedCard(internship)
                        }
                    }
                }

                item {
                    Text(
                        text = "Trending Internships",
                        fontSize = 20.sp,
                        fontWeight = FontWeight.Bold,
                        modifier = Modifier.padding(vertical = 8.dp)
                    )
                }

                items(internships.drop(4)) { internship ->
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
}

@Composable
fun RecommendedCard(internship: Internship) {
    Card(
        modifier = Modifier.width(280.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant),
        shape = MaterialTheme.shapes.large
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            Text(text = internship.title, fontWeight = FontWeight.Bold, maxLines = 1)
            Text(text = internship.company, color = MaterialTheme.colorScheme.primary, fontSize = 14.sp)
            Spacer(modifier = Modifier.height(8.dp))
            Text(text = "Stipend: ${internship.stipend}", fontSize = 12.sp)
            Text(text = internship.location, fontSize = 12.sp)
        }
    }
}

@Composable
fun InternshipCard(internship: Internship, onApply: () -> Unit) {
    Card(
        modifier = Modifier.fillMaxWidth(),
        elevation = CardDefaults.cardElevation(defaultElevation = 4.dp),
        colors = CardDefaults.cardColors(containerColor = Color.White)
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            Text(text = internship.title, fontSize = 18.sp, fontWeight = FontWeight.Bold)
            Text(text = internship.company, color = Color.Gray)
            Spacer(modifier = Modifier.height(8.dp))
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                Text(text = internship.location, fontSize = 14.sp)
                Text(text = internship.stipend, fontWeight = FontWeight.Medium, color = MaterialTheme.colorScheme.primary)
            }
            Spacer(modifier = Modifier.height(12.dp))
            Button(
                onClick = onApply,
                modifier = Modifier.align(Alignment.End),
                shape = MaterialTheme.shapes.medium
            ) {
                Text("Apply Now")
            }
        }
    }
}
