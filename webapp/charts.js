/**
 * ==========================================================================
 * PulseGuard Web Application - Health Analytics & Trend Chart Engine
 * Lightweight 2D HTML5 Canvas Graphing Library for Vitals Analytics
 * ==========================================================================
 */

class VitalsChartEngine {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext('2d');

    this.initCanvas();
    window.addEventListener('resize', () => this.initCanvas());
  }

  initCanvas() {
    if (!this.canvas) return;
    const rect = this.canvas.parentElement.getBoundingClientRect();
    this.width = rect.width || 700;
    this.height = rect.height || 280;

    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = this.width * dpr;
    this.canvas.height = this.height * dpr;
    this.ctx.scale(dpr, dpr);
  }

  // Render Multi-Line Vitals Trend Chart
  renderChart(dataSeries, labels, options = {}) {
    if (!this.canvas || !dataSeries || dataSeries.length === 0) return;
    const ctx = this.ctx;
    const width = this.width;
    const height = this.height;

    const padding = { top: 30, right: 30, bottom: 40, left: 55 };
    const chartW = width - padding.left - padding.right;
    const chartH = height - padding.top - padding.bottom;

    // Clear background
    ctx.clearRect(0, 0, width, height);

    // Compute min and max y values across all series
    let minY = Infinity;
    let maxY = -Infinity;
    dataSeries.forEach(series => {
      series.data.forEach(val => {
        if (val < minY) minY = val;
        if (val > maxY) maxY = val;
      });
    });

    // Add padding to range
    const range = (maxY - minY) || 1;
    minY = Math.floor(minY - range * 0.1);
    maxY = Math.ceil(maxY + range * 0.1);

    // Draw horizontal grid lines & Y-axis labels
    const gridRows = 5;
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.fillStyle = '#64748b';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1;

    for (let i = 0; i <= gridRows; i++) {
      const y = padding.top + (chartH / gridRows) * i;
      const val = Math.round(maxY - ((maxY - minY) / gridRows) * i);

      // Grid line
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(width - padding.right, y);
      ctx.stroke();

      // Label
      ctx.textAlign = 'right';
      ctx.fillText(val, padding.left - 10, y + 4);
    }

    // Draw X-axis Labels
    const numPoints = labels.length;
    const stepX = chartW / (numPoints - 1);
    ctx.textAlign = 'center';

    labels.forEach((label, i) => {
      const x = padding.left + stepX * i;
      ctx.fillText(label, x, height - 12);
    });

    // Draw Data Series
    dataSeries.forEach(series => {
      const color = series.color || '#00e5ff';
      const points = series.data.map((val, i) => {
        const x = padding.left + stepX * i;
        const y = padding.top + chartH - ((val - minY) / (maxY - minY)) * chartH;
        return { x, y, val };
      });

      // Fill Gradient under line
      if (series.fill) {
        const grad = ctx.createLinearGradient(0, padding.top, 0, height - padding.bottom);
        grad.addColorStop(0, series.fillColor || 'rgba(0, 229, 255, 0.25)');
        grad.addColorStop(1, 'rgba(0, 229, 255, 0.0)');

        ctx.beginPath();
        ctx.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) {
          ctx.lineTo(points[i].x, points[i].y);
        }
        ctx.lineTo(points[points.length - 1].x, padding.top + chartH);
        ctx.lineTo(points[0].x, padding.top + chartH);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();
      }

      // Draw Smooth Line
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.shadowBlur = 8;
      ctx.shadowColor = color;

      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) {
        // Control points for smooth bezier curve
        const prev = points[i - 1];
        const curr = points[i];
        const cpX = (prev.x + curr.x) / 2;
        ctx.bezierCurveTo(cpX, prev.y, cpX, curr.y, curr.x, curr.y);
      }
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Draw Data Dots
      points.forEach(pt => {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
        ctx.fillStyle = '#0b132b';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = color;
        ctx.stroke();
      });
    });
  }
}

// Export class globally
window.VitalsChartEngine = VitalsChartEngine;
