/**
 * ==========================================================================
 * PulseGuard Web Application - ECG & PPG Canvas Waveform Rendering Engine
 * 60 FPS Real-Time Bio-Sensor Data Visualization (AD8232 & MAX30102)
 * ==========================================================================
 */

class WaveformEngine {
  constructor(canvasId, type = 'ecg') {
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext('2d');
    this.type = type; // 'ecg', 'ppg', or 'mini'

    this.isRunning = false;
    this.animationId = null;

    // Grid and Wave Params
    this.sweepX = 0;
    this.sweepSpeed = 2.5; // pixels per frame
    this.gain = 1.0;
    this.rhythmMode = 'normal'; // 'normal', 'tachycardia', 'bradycardia', 'arrhythmia'

    // Data buffer for sweep-line rendering
    this.points = [];
    this.lastY = 0;

    // Cardiac Cycle State Engine
    this.phase = 0;
    this.bpm = 75;

    // Audio Bleep Hook Callback
    this.onHeartbeat = null;

    this.initCanvas();
    window.addEventListener('resize', () => this.initCanvas());
  }

  initCanvas() {
    if (!this.canvas) return;
    const rect = this.canvas.parentElement.getBoundingClientRect();
    this.width = rect.width || 600;
    this.height = rect.height || 220;

    // Account for high-DPI retina displays
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = this.width * dpr;
    this.canvas.height = this.height * dpr;
    this.ctx.scale(dpr, dpr);

    this.points = new Array(Math.floor(this.width)).fill(this.height / 2);
    this.lastY = this.height / 2;
    this.drawGrid();
  }

  setGain(gain) {
    this.gain = parseFloat(gain);
  }

  setSpeed(speed) {
    this.sweepSpeed = parseFloat(speed);
  }

  setRhythmMode(mode) {
    this.rhythmMode = mode;
    if (mode === 'tachycardia') this.bpm = 125;
    else if (mode === 'bradycardia') this.bpm = 48;
    else if (mode === 'arrhythmia') this.bpm = 88;
    else this.bpm = 72;
  }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.loop();
  }

  stop() {
    this.isRunning = false;
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
    }
  }

  // Draw ECG Medical Grid Lines (5mm / 1mm standard)
  drawGrid() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    // Background fill
    ctx.fillStyle = '#040914';
    ctx.fillRect(0, 0, this.width, this.height);

    if (this.type === 'mini') return; // Simplified mini grid

    // Grid sizing
    const minorGrid = 10;
    const majorGrid = 50;

    // Minor Grid
    ctx.lineWidth = 0.5;
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.05)';
    ctx.beginPath();
    for (let x = 0; x < this.width; x += minorGrid) {
      ctx.moveTo(x, 0); ctx.lineTo(x, this.height);
    }
    for (let y = 0; y < this.height; y += minorGrid) {
      ctx.moveTo(0, y); ctx.lineTo(this.width, y);
    }
    ctx.stroke();

    // Major Grid
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.15)';
    ctx.beginPath();
    for (let x = 0; x < this.width; x += majorGrid) {
      ctx.moveTo(x, 0); ctx.lineTo(x, this.height);
    }
    for (let y = 0; y < this.height; y += majorGrid) {
      ctx.moveTo(0, y); ctx.lineTo(this.width, y);
    }
    ctx.stroke();
  }

  // Calculate Synthetic Waveform Sample (P-Q-R-S-T cardiac cycle)
  generateSample() {
    // Cardiac period in frames
    const cycleLength = (60 / this.bpm) * 60; // 60fps baseline
    const cyclePos = (this.phase % cycleLength) / cycleLength;

    let signal = 0;
    const centerY = this.height / 2;

    if (this.type === 'ecg') {
      // P-Q-R-S-T Synthetic Math Model
      if (cyclePos > 0.05 && cyclePos < 0.15) {
        // P Wave
        const t = (cyclePos - 0.1) / 0.05;
        signal = 12 * Math.exp(-t * t * 4);
      } else if (cyclePos >= 0.15 && cyclePos < 0.18) {
        // Q Deflection
        signal = -15;
      } else if (cyclePos >= 0.18 && cyclePos < 0.24) {
        // R Spike (Sharp High Voltage)
        const t = (cyclePos - 0.21) / 0.03;
        signal = 85 * (1 - Math.abs(t));
        if (Math.abs(t) < 0.1 && this.onHeartbeat) {
          this.onHeartbeat();
        }
      } else if (cyclePos >= 0.24 && cyclePos < 0.28) {
        // S Deflection
        signal = -30;
      } else if (cyclePos > 0.35 && cyclePos < 0.55) {
        // T Wave
        const t = (cyclePos - 0.45) / 0.1;
        signal = 22 * Math.exp(-t * t * 3);
      } else {
        // Isoelectric Baseline Noise
        signal = (Math.random() - 0.5) * 2;
      }

      // Arrhythmia Premature Ventricular Contraction (PVC) Injection
      if (this.rhythmMode === 'arrhythmia' && Math.random() < 0.015) {
        signal = (Math.random() > 0.5 ? 95 : -60);
      }
    } else if (this.type === 'ppg') {
      // Photoplethysmogram Arterial Pulse Wave Model
      if (cyclePos >= 0.1 && cyclePos <= 0.6) {
        const t = (cyclePos - 0.1) / 0.5;
        signal = 65 * Math.sin(t * Math.PI) + 15 * Math.sin(t * Math.PI * 2);
      } else {
        signal = (Math.random() - 0.5) * 1.5;
      }
    }

    this.phase++;
    return centerY - signal * this.gain;
  }

  loop() {
    if (!this.isRunning) return;

    this.drawGrid();

    // Advance sweep index
    const steps = Math.ceil(this.sweepSpeed);
    for (let s = 0; s < steps; s++) {
      const currentX = Math.floor((this.sweepX + s) % this.width);
      const newY = this.generateSample();
      this.points[currentX] = newY;
    }

    const currentX = Math.floor(this.sweepX % this.width);
    const eraseWidth = 25; // Clear leading edge gap ahead of sweep line

    // Draw active waveform
    const ctx = this.ctx;
    ctx.lineWidth = this.type === 'ecg' ? 2 : 2.5;
    ctx.strokeStyle = this.type === 'ecg' ? '#00e5ff' : '#06d6a0';
    ctx.shadowBlur = 10;
    ctx.shadowColor = this.type === 'ecg' ? '#00e5ff' : '#06d6a0';

    ctx.beginPath();
    let started = false;

    for (let x = 0; x < this.width; x++) {
      // Skip rendering in the erase zone behind the sweep cursor
      if (x >= currentX && x < currentX + eraseWidth) {
        started = false;
        continue;
      }

      const y = this.points[x];
      if (!started) {
        ctx.moveTo(x, y);
        started = true;
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.stroke();
    ctx.shadowBlur = 0; // Reset shadow

    // Draw Medical Sweep Beam Cursor Line
    ctx.fillStyle = this.type === 'ecg' ? 'rgba(0, 229, 255, 0.9)' : 'rgba(6, 214, 160, 0.9)';
    ctx.fillRect(currentX, 0, 2, this.height);

    // Fade trail effect directly ahead of sweep line
    const grad = ctx.createLinearGradient(currentX, 0, currentX + eraseWidth, 0);
    grad.addColorStop(0, 'rgba(4, 9, 20, 0.95)');
    grad.addColorStop(1, 'rgba(4, 9, 20, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(currentX, 0, eraseWidth, this.height);

    this.sweepX = (this.sweepX + this.sweepSpeed) % this.width;

    this.animationId = requestAnimationFrame(() => this.loop());
  }
}

// Export class globally
window.WaveformEngine = WaveformEngine;
