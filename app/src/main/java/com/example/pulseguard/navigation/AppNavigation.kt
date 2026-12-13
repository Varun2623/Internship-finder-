package com.example.pulseguard.navigation

import androidx.compose.runtime.Composable
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import com.example.pulseguard.ui.HomeScreen
import com.example.pulseguard.ui.screens.AdminScreen
import com.example.pulseguard.ui.screens.LoginScreen
import com.example.pulseguard.ui.screens.MainContainer
import com.example.pulseguard.ui.screens.SignupScreen
import com.example.pulseguard.ui.screens.SplashScreen
import com.example.pulseguard.viewmodel.AuthViewModel
import com.example.pulseguard.viewmodel.InternshipViewModel

@Composable
fun AppNavigation(internshipViewModel: InternshipViewModel, authViewModel: AuthViewModel) {
    val navController = rememberNavController()

    NavHost(navController = navController, startDestination = "main") {
        composable("splash") {
            SplashScreen(onNext = {
                val nextRoute = if (authViewModel.user.value != null) "main" else "login"
                navController.navigate(nextRoute) {
                    popUpTo("splash") { inclusive = true }
                }
            })
        }
        composable("login") {
            LoginScreen(
                viewModel = authViewModel,
                onNavigateToSignup = { navController.navigate("signup") },
                onLoginSuccess = { 
                    navController.navigate("main") {
                        popUpTo("login") { inclusive = true }
                    }
                },
                onAdminLogin = {
                    navController.navigate("admin")
                }
            )
        }
        composable("signup") {
            SignupScreen(
                viewModel = authViewModel,
                onNavigateToLogin = { navController.navigate("login") },
                onSignupSuccess = { 
                    navController.navigate("main") {
                        popUpTo("signup") { inclusive = true }
                    }
                }
            )
        }
        composable("main") {
            MainContainer(
                internshipViewModel = internshipViewModel,
                authViewModel = authViewModel,
                onLogout = {
                    navController.navigate("login") {
                        popUpTo("main") { inclusive = true }
                    }
                }
            )
        }
        composable("admin") {
            AdminScreen(
                viewModel = internshipViewModel,
                onInternshipAdded = {
                    navController.popBackStack()
                }
            )
        }
    }
}
