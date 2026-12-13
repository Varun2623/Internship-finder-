package com.example.pulseguard;

import android.content.Intent;
import android.os.Bundle;
import android.view.View;
import android.widget.ImageView;
import android.widget.TextView;
import android.widget.Toast;
import androidx.activity.EdgeToEdge;
import androidx.appcompat.app.AppCompatActivity;
import androidx.cardview.widget.CardView;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.google.android.material.button.MaterialButton;
import java.util.Calendar;

public class DashboardActivity extends AppCompatActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_dashboard);

        // Apply Window Insets for proper alignment
        ViewCompat.setOnApplyWindowInsetsListener(findViewById(R.id.header), (v, insets) -> {
            Insets systemBars = insets.getInsets(WindowInsetsCompat.Type.systemBars());
            v.setPadding(v.getPaddingLeft(), systemBars.top + (int)(20 * getResources().getDisplayMetrics().density), 
                        v.getPaddingRight(), v.getPaddingBottom());
            return insets;
        });

        ViewCompat.setOnApplyWindowInsetsListener(findViewById(R.id.bottomNavigation), (v, insets) -> {
            Insets systemBars = insets.getInsets(WindowInsetsCompat.Type.systemBars());
            v.setPadding(0, 0, 0, systemBars.bottom);
            return insets;
        });

        // Dynamic Greeting
        updateGreeting();

        // Top Navigation Actions
        findViewById(R.id.btnNotifications).setOnClickListener(v -> {
            Toast.makeText(this, "No new notifications", Toast.LENGTH_SHORT).show();
            // Intent intent = new Intent(this, NotificationsActivity.class);
            // startActivity(intent);
        });

        findViewById(R.id.btnProfile).setOnClickListener(v -> {
            Toast.makeText(this, "Opening Profile...", Toast.LENGTH_SHORT).show();
            // Intent intent = new Intent(this, ProfileActivity.class);
            // startActivity(intent);
        });

        // Navigation to Monitor Screen
        MaterialButton btnStartMonitoring = findViewById(R.id.btnStartMonitoring);
        TextView navMonitor = findViewById(R.id.navMonitor);
        CardView cardEcgWaveform = findViewById(R.id.cardEcgWaveform);

        View.OnClickListener goToMonitor = v -> {
            Intent intent = new Intent(DashboardActivity.this, MonitorActivity.class);
            startActivity(intent);
        };

        btnStartMonitoring.setOnClickListener(goToMonitor);
        navMonitor.setOnClickListener(goToMonitor);
        cardEcgWaveform.setOnClickListener(goToMonitor);

        // Navigation to Reports Screen
        findViewById(R.id.navReports).setOnClickListener(v -> {
            Intent intent = new Intent(DashboardActivity.this, ReportsActivity.class);
            startActivity(intent);
        });

        // Navigation for Settings
        findViewById(R.id.navSettings).setOnClickListener(v -> {
            Intent intent = new Intent(DashboardActivity.this, SettingsActivity.class);
            startActivity(intent);
        });
    }

    private void updateGreeting() {
        TextView tvGreeting = findViewById(R.id.tvGreeting);
        Calendar c = Calendar.getInstance();
        int timeOfDay = c.get(Calendar.HOUR_OF_DAY);

        if (timeOfDay >= 0 && timeOfDay < 12) {
            tvGreeting.setText(R.string.good_morning);
        } else if (timeOfDay >= 12 && timeOfDay < 16) {
            tvGreeting.setText(R.string.good_afternoon);
        } else if (timeOfDay >= 16 && timeOfDay < 21) {
            tvGreeting.setText(R.string.good_evening);
        } else {
            tvGreeting.setText(R.string.welcome_back); // Late night
        }
    }
}
