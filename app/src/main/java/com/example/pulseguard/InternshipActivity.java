package com.example.pulseguard;

import android.os.Bundle;
import android.view.View;
import android.widget.ImageButton;
import android.widget.ProgressBar;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;
import androidx.appcompat.widget.SwitchCompat;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;
import androidx.work.PeriodicWorkRequest;
import androidx.work.WorkManager;

import java.util.ArrayList;
import java.util.concurrent.TimeUnit;

public class InternshipActivity extends AppCompatActivity {

    private ImageButton btnBack;
    private SwitchCompat switchAutoScan;
    private RecyclerView rvInternships;
    private ProgressBar progressBar;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_internship);

        initViews();
        setupListeners();
        
        // Initial setup for RecyclerView
        rvInternships.setLayoutManager(new LinearLayoutManager(this));
        // We will need an adapter later
    }

    private void initViews() {
        btnBack = findViewById(R.id.btnBack);
        switchAutoScan = findViewById(R.id.switchAutoScan);
        rvInternships = findViewById(R.id.rvInternships);
        progressBar = findViewById(R.id.progressBar);
    }

    private void setupListeners() {
        btnBack.setOnClickListener(v -> finish());

        switchAutoScan.setOnCheckedChangeListener((buttonView, isChecked) -> {
            if (isChecked) {
                startAutoScanning();
            } else {
                stopAutoScanning();
            }
        });
    }

    private void startAutoScanning() {
        PeriodicWorkRequest scanRequest = new PeriodicWorkRequest.Builder(ScraperWorker.class, 15, TimeUnit.MINUTES)
                .addTag("internship_scan")
                .build();

        WorkManager.getInstance(this).enqueue(scanRequest);
        Toast.makeText(this, "Automatic scanning started (Every 15 mins)", Toast.LENGTH_SHORT).show();
    }

    private void stopAutoScanning() {
        WorkManager.getInstance(this).cancelAllWorkByTag("internship_scan");
        Toast.makeText(this, "Automatic scanning stopped", Toast.LENGTH_SHORT).show();
    }
}
