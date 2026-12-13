package com.example.pulseguard;

import android.content.Intent;
import android.os.Bundle;
import android.widget.ImageButton;
import androidx.activity.EdgeToEdge;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.google.android.material.button.MaterialButton;

public class ConnectActivity extends AppCompatActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_connect);

        ViewCompat.setOnApplyWindowInsetsListener(findViewById(R.id.main_connect_root), (v, insets) -> {
            Insets systemBars = insets.getInsets(WindowInsetsCompat.Type.systemBars());
            v.setPadding(systemBars.left, systemBars.top, systemBars.right, systemBars.bottom);
            return insets;
        });

        ImageButton btnBack = findViewById(R.id.btnBack);
        btnBack.setOnClickListener(v -> finish());

        // Connect buttons
        MaterialButton btnConnect1 = findViewById(R.id.btnConnect1);
        MaterialButton btnConnect2 = findViewById(R.id.btnConnect2);
        MaterialButton btnConnect3 = findViewById(R.id.btnConnect3);

        btnConnect1.setOnClickListener(v -> navigateToDashboard());
        btnConnect2.setOnClickListener(v -> navigateToDashboard());
        btnConnect3.setOnClickListener(v -> navigateToDashboard());
    }

    private void navigateToDashboard() {
        Intent intent = new Intent(ConnectActivity.this, DashboardActivity.class);
        intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
        startActivity(intent);
    }
}