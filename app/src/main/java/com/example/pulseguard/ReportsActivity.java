package com.example.pulseguard;

import android.content.Intent;
import android.os.Bundle;
import android.widget.ImageButton;
import androidx.activity.EdgeToEdge;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

public class ReportsActivity extends AppCompatActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_reports);

        // Apply Window Insets for proper alignment
        ViewCompat.setOnApplyWindowInsetsListener(findViewById(R.id.appBar), (v, insets) -> {
            Insets systemBars = insets.getInsets(WindowInsetsCompat.Type.systemBars());
            v.setPadding(v.getPaddingLeft(), systemBars.top, v.getPaddingRight(), v.getPaddingBottom());
            return insets;
        });

        ViewCompat.setOnApplyWindowInsetsListener(findViewById(R.id.bottomNavigation), (v, insets) -> {
            Insets systemBars = insets.getInsets(WindowInsetsCompat.Type.systemBars());
            v.setPadding(0, 0, 0, systemBars.bottom);
            return insets;
        });

        ImageButton btnBack = findViewById(R.id.btnBack);
        btnBack.setOnClickListener(v -> finish());

        // Bottom Navigation Click Listeners
        findViewById(R.id.navDashboard).setOnClickListener(v -> {
            Intent intent = new Intent(ReportsActivity.this, DashboardActivity.class);
            startActivity(intent);
            finish();
        });

        findViewById(R.id.navMonitor).setOnClickListener(v -> {
            Intent intent = new Intent(ReportsActivity.this, MonitorActivity.class);
            startActivity(intent);
            finish();
        });

        findViewById(R.id.navSettings).setOnClickListener(v -> {
            Intent intent = new Intent(ReportsActivity.this, SettingsActivity.class);
            startActivity(intent);
            finish();
        });
    }
}
