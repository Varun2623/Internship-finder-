package com.example.pulseguard;

import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.widget.Toast;
import androidx.activity.EdgeToEdge;
import androidx.appcompat.app.AppCompatActivity;
import androidx.appcompat.app.AppCompatDelegate;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.google.android.material.materialswitch.MaterialSwitch;

public class SettingsActivity extends AppCompatActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_settings);

        // Apply Window Insets for proper alignment
        ViewCompat.setOnApplyWindowInsetsListener(findViewById(R.id.header), (v, insets) -> {
            Insets systemBars = insets.getInsets(WindowInsetsCompat.Type.systemBars());
            v.setPadding(v.getPaddingLeft(), systemBars.top, v.getPaddingRight(), v.getPaddingBottom());
            return insets;
        });

        ViewCompat.setOnApplyWindowInsetsListener(findViewById(R.id.bottomNavigation), (v, insets) -> {
            Insets systemBars = insets.getInsets(WindowInsetsCompat.Type.systemBars());
            v.setPadding(0, 0, 0, systemBars.bottom);
            return insets;
        });

        // Push Notifications Switch
        MaterialSwitch switchPush = findViewById(R.id.switchPush);
        switchPush.setOnCheckedChangeListener((buttonView, isChecked) -> {
            String status = isChecked ? "Push Notifications Enabled" : "Push Notifications Disabled";
            Toast.makeText(this, status, Toast.LENGTH_SHORT).show();
        });

        // Sound Alerts Switch
        MaterialSwitch switchSound = findViewById(R.id.switchSound);
        switchSound.setOnCheckedChangeListener((buttonView, isChecked) -> {
            String status = isChecked ? "Sound Alerts Enabled" : "Sound Alerts Disabled";
            Toast.makeText(this, status, Toast.LENGTH_SHORT).show();
        });

        // Data Privacy Click
        findViewById(R.id.rowPrivacy).setOnClickListener(v -> {
            Toast.makeText(this, "Opening Privacy Policy...", Toast.LENGTH_SHORT).show();
            // Example: Open a URL
            // Intent browserIntent = new Intent(Intent.ACTION_VIEW, Uri.parse("https://www.example.com/privacy"));
            // startActivity(browserIntent);
        });

        // Change Password Click
        findViewById(R.id.rowPassword).setOnClickListener(v -> {
            Toast.makeText(this, "Redirecting to Change Password...", Toast.LENGTH_SHORT).show();
            // Replace with actual Change Password Activity if exists
            // Intent intent = new Intent(this, ChangePasswordActivity.class);
            // startActivity(intent);
        });

        // Dark Mode Switch
        MaterialSwitch switchDark = findViewById(R.id.switchDark);
        // Set initial state based on current theme
        switchDark.setChecked(AppCompatDelegate.getDefaultNightMode() == AppCompatDelegate.MODE_NIGHT_YES);
        switchDark.setOnCheckedChangeListener((buttonView, isChecked) -> {
            if (isChecked) {
                AppCompatDelegate.setDefaultNightMode(AppCompatDelegate.MODE_NIGHT_YES);
            } else {
                AppCompatDelegate.setDefaultNightMode(AppCompatDelegate.MODE_NIGHT_NO);
            }
            Toast.makeText(this, "Theme Updated", Toast.LENGTH_SHORT).show();
        });

        // About Navigation
        findViewById(R.id.rowAbout).setOnClickListener(v -> {
            Toast.makeText(this, "Version: 2.1.0", Toast.LENGTH_SHORT).show();
            // Intent intent = new Intent(this, AboutActivity.class);
            // startActivity(intent);
        });

        // Device Model Info
        findViewById(R.id.rowDevice).setOnClickListener(v -> {
            Toast.makeText(this, "Device: AD8232 + MAX30102", Toast.LENGTH_SHORT).show();
        });

        // Sign Out
        findViewById(R.id.btnSignOut).setOnClickListener(v -> {
            Intent intent = new Intent(this, MainActivity.class);
            intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
            startActivity(intent);
            finish();
        });

        // Bottom Navigation
        findViewById(R.id.navDashboard).setOnClickListener(v -> {
            Intent intent = new Intent(this, DashboardActivity.class);
            startActivity(intent);
            finish();
        });

        findViewById(R.id.navMonitor).setOnClickListener(v -> {
            Intent intent = new Intent(this, MonitorActivity.class);
            startActivity(intent);
            finish();
        });

        findViewById(R.id.navReports).setOnClickListener(v -> {
            Intent intent = new Intent(this, ReportsActivity.class);
            startActivity(intent);
            finish();
        });
    }
}
