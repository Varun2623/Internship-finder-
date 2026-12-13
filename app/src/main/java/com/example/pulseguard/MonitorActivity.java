package com.example.pulseguard;

import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.View;
import android.widget.ImageButton;
import android.widget.ImageView;
import android.widget.TextView;
import androidx.activity.EdgeToEdge;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.google.android.material.button.MaterialButton;
import java.util.Random;

public class MonitorActivity extends AppCompatActivity {

    private ImageView ivEcgWave, ivPpgWave;
    private TextView tvBpmValue, tvBpValue, tvSpo2Value;
    private View liveTag, liveDot;
    private MaterialButton btnStopMonitoring;
    private boolean isMonitoring = true;
    private final Handler waveHandler = new Handler(Looper.getMainLooper());
    private Runnable waveRunnable;
    private float offset = 0;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_monitor);

        // Apply Window Insets for proper alignment
        ViewCompat.setOnApplyWindowInsetsListener(findViewById(R.id.monitorHeader), (v, insets) -> {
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

        ivEcgWave = findViewById(R.id.ivEcgWave);
        ivPpgWave = findViewById(R.id.ivPpgWave);
        tvBpmValue = findViewById(R.id.tvBpmValue);
        tvBpValue = findViewById(R.id.tvBpValue);
        tvSpo2Value = findViewById(R.id.tvSpo2Value);
        liveTag = findViewById(R.id.liveTag);
        liveDot = findViewById(R.id.liveDot);
        btnStopMonitoring = findViewById(R.id.btnStopMonitoring);

        ImageButton btnBack = findViewById(R.id.btnBack);
        btnBack.setOnClickListener(v -> finish());

        // Navigation to Dashboard
        findViewById(R.id.navDashboard).setOnClickListener(v -> {
            stopMonitoring();
            Intent intent = new Intent(MonitorActivity.this, DashboardActivity.class);
            startActivity(intent);
            finish();
        });

        // Navigation to Reports
        findViewById(R.id.navReports).setOnClickListener(v -> {
            stopMonitoring();
            Intent intent = new Intent(MonitorActivity.this, ReportsActivity.class);
            startActivity(intent);
            finish();
        });

        // Navigation to Settings
        findViewById(R.id.navSettings).setOnClickListener(v -> {
            stopMonitoring();
            Intent intent = new Intent(MonitorActivity.this, SettingsActivity.class);
            startActivity(intent);
            finish();
        });

        btnStopMonitoring.setOnClickListener(v -> {
            if (isMonitoring) {
                stopMonitoring();
            } else {
                startMonitoring();
            }
        });

        startMonitoring();
    }

    private void startMonitoring() {
        isMonitoring = true;
        btnStopMonitoring.setText(R.string.stop_monitoring);
        btnStopMonitoring.setBackgroundTintList(android.content.res.ColorStateList.valueOf(ContextCompat.getColor(this, R.color.stop_red)));
        liveTag.setVisibility(View.VISIBLE);
        
        tvBpmValue.setText("--");
        tvBpValue.setText("--/--");
        tvSpo2Value.setText("--");

        waveRunnable = new Runnable() {
            @Override
            public void run() {
                if (!isMonitoring) return;
                
                offset -= 10;
                if (offset <= -400) {
                    offset = 0;
                }
                ivEcgWave.setTranslationX(offset);
                ivPpgWave.setTranslationX(offset);
                
                if (System.currentTimeMillis() % 1000 < 500) {
                    liveDot.setAlpha(1.0f);
                } else {
                    liveDot.setAlpha(0.2f);
                }
                
                waveHandler.postDelayed(this, 30);
            }
        };
        waveHandler.post(waveRunnable);
    }

    private void stopMonitoring() {
        isMonitoring = false;
        waveHandler.removeCallbacks(waveRunnable);
        btnStopMonitoring.setText(R.string.start_monitoring);
        btnStopMonitoring.setBackgroundTintList(android.content.res.ColorStateList.valueOf(ContextCompat.getColor(this, R.color.primary_teal)));
        liveTag.setVisibility(View.INVISIBLE);

        Random random = new Random();
        int bpm = 70 + random.nextInt(15);
        int sys = 110 + random.nextInt(20);
        int dia = 70 + random.nextInt(15);
        int spo2 = 96 + random.nextInt(4);

        tvBpmValue.setText(String.valueOf(bpm));
        tvBpValue.setText(getString(R.string.bp_format, sys, dia));
        tvSpo2Value.setText(String.valueOf(spo2));
    }

    @Override
    protected void onDestroy() {
        super.onDestroy();
        stopMonitoring();
    }
}
