package com.example.pulseguard;

import android.content.Intent;
import android.os.Bundle;
import android.view.View;
import android.widget.TextView;

import androidx.activity.EdgeToEdge;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

import com.google.android.material.button.MaterialButton;
import com.google.android.material.textfield.TextInputEditText;

public class MainActivity extends AppCompatActivity {

    private TextView btnPatientToggle;
    private TextView btnDoctorToggle;
    private TextView tvIdLabel;
    private TextInputEditText etId;
    private MaterialButton btnSignIn;
    private MaterialButton btnInternships;
    private View btnGoogle;
    private View btnApple;

    private boolean isDoctorSelected = true;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_main);

        ViewCompat.setOnApplyWindowInsetsListener(findViewById(R.id.main), (v, insets) -> {
            Insets systemBars = insets.getInsets(WindowInsetsCompat.Type.systemBars());
            v.setPadding(systemBars.left, systemBars.top, systemBars.right, systemBars.bottom);
            return insets;
        });

        // Initialize Views
        btnPatientToggle = findViewById(R.id.btnPatientToggle);
        btnDoctorToggle = findViewById(R.id.btnDoctorToggle);
        tvIdLabel = findViewById(R.id.tvIdLabel);
        etId = findViewById(R.id.etId);
        btnSignIn = findViewById(R.id.btnSignIn);
        btnInternships = findViewById(R.id.btnInternships);
        btnGoogle = findViewById(R.id.btnGoogle);
        btnApple = findViewById(R.id.btnApple);

        // Set Initial State
        updateToggleState();

        // Toggle Click Listeners
        btnPatientToggle.setOnClickListener(v -> {
            if (isDoctorSelected) {
                isDoctorSelected = false;
                updateToggleState();
            }
        });

        btnDoctorToggle.setOnClickListener(v -> {
            if (!isDoctorSelected) {
                isDoctorSelected = true;
                updateToggleState();
            }
        });

        // Button Click Listeners
        btnSignIn.setOnClickListener(v -> navigateToConnect());
        btnInternships.setOnClickListener(v -> {
            Intent intent = new Intent(MainActivity.this, InternshipActivity.class);
            startActivity(intent);
        });
        btnGoogle.setOnClickListener(v -> navigateToConnect());
        btnApple.setOnClickListener(v -> navigateToConnect());
    }

    private void navigateToConnect() {
        Intent intent = new Intent(MainActivity.this, ConnectActivity.class);
        startActivity(intent);
    }

    private void updateToggleState() {
        if (isDoctorSelected) {
            btnDoctorToggle.setBackgroundResource(R.drawable.bg_toggle_selected);
            btnDoctorToggle.setTextColor(ContextCompat.getColor(this, R.color.white));
            btnDoctorToggle.setCompoundDrawablesWithIntrinsicBounds(R.drawable.ic_doctor, 0, 0, 0);
            btnDoctorToggle.setCompoundDrawableTintList(ContextCompat.getColorStateList(this, R.color.white));
            
            btnPatientToggle.setBackground(null);
            btnPatientToggle.setTextColor(ContextCompat.getColor(this, R.color.text_secondary));
            btnPatientToggle.setCompoundDrawablesWithIntrinsicBounds(R.drawable.ic_person, 0, 0, 0);
            btnPatientToggle.setCompoundDrawableTintList(ContextCompat.getColorStateList(this, R.color.text_secondary));

            tvIdLabel.setText(R.string.doctor_id_email);
            etId.setHint(R.string.enter_doctor_id);
        } else {
            btnPatientToggle.setBackgroundResource(R.drawable.bg_toggle_selected);
            btnPatientToggle.setTextColor(ContextCompat.getColor(this, R.color.white));
            btnPatientToggle.setCompoundDrawablesWithIntrinsicBounds(R.drawable.ic_person, 0, 0, 0);
            btnPatientToggle.setCompoundDrawableTintList(ContextCompat.getColorStateList(this, R.color.white));
            
            btnDoctorToggle.setBackground(null);
            btnDoctorToggle.setTextColor(ContextCompat.getColor(this, R.color.text_secondary));
            btnDoctorToggle.setCompoundDrawablesWithIntrinsicBounds(R.drawable.ic_doctor, 0, 0, 0);
            btnDoctorToggle.setCompoundDrawableTintList(ContextCompat.getColorStateList(this, R.color.text_secondary));

            tvIdLabel.setText(R.string.patient_id_email);
            etId.setHint(R.string.enter_patient_id);
        }
        etId.setInputType(android.text.InputType.TYPE_CLASS_TEXT | android.text.InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD);
    }
}