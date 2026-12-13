/**
 * Zero-dependency Node.js Baseline Load Runner (Fallback when k6 is not installed)
 * Simulates 100 concurrent virtual users running continuously for 1 minute (60s).
 * If BASE_URL is not provided, automatically serves webapp/ on a local HTTP port.
 *
 * Run:
 *   node security-tests/load/node-load-test.js
 *   BASE_URL=http://localhost:3000 DURATION_SEC=60 VUS=100 node security-tests/load/node-load-test.js
 */

const fs = require('fs');
const http = require('http');
const path = require('path');

const VUS = Number(process.env.VUS) || 100;
const DURATION_SEC = Number(process.env.DURATION_SEC) || 60;
const THINK_MS = Number(process.env.THINK_MS) || 200;
const WEBAPP_DIR = path.resolve(__dirname, '../../webapp');
const OUT_MD = path.resolve(__dirname, '../../Vulnerability Test Results/load-test-summary.md');

function startLocalWebappServer() {
  const mime = {
    '.html': 'text/html',
    '.js': 'application/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
  };

  const server = http.createServer((req, res) => {
    const cleanUrl = (req.url || '/').split('?')[0];
    const relPath = cleanUrl === '/' ? 'index.html' : cleanUrl.replace(/^\/+/, '');
    const filePath = path.join(WEBAPP_DIR, relPath);
    if (!filePath.startsWith(WEBAPP_DIR) || !fs.existsSync(filePath)) {
      res.writeHead(404);
      return res.end('Not found');
    }
    const ext = path.extname(filePath);
    res.writeHead(200, { 'Content-Type': mime[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, url: `http://127.0.0.1:${port}/index.html` });
    });
  });
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function run() {
  let localServer = null;
  let targetUrl = process.env.BASE_URL;

  if (!targetUrl) {
    const started = await startLocalWebappServer();
    localServer = started.server;
    targetUrl = started.url;
  }

  console.log(`Starting Baseline Load Test: ${VUS} VUs for ${DURATION_SEC}s -> ${targetUrl}`);

  const durations = [];
  let totalReqs = 0;
  let failedReqs = 0;
  const endTime = Date.now() + DURATION_SEC * 1000;
  const startTime = Date.now();

  async function virtualUser() {
    while (Date.now() < endTime) {
      const t0 = performance.now();
      try {
        const res = await fetch(targetUrl);
        await res.arrayBuffer();
        const elapsed = performance.now() - t0;
        durations.push(elapsed);
        totalReqs++;
        if (!res.ok) failedReqs++;
      } catch {
        const elapsed = performance.now() - t0;
        durations.push(elapsed);
        totalReqs++;
        failedReqs++;
      }
      if (THINK_MS > 0 && Date.now() < endTime) {
        await sleep(THINK_MS);
      }
    }
  }

  await Promise.all(Array.from({ length: VUS }, () => virtualUser()));

  const actualSec = Math.max(0.001, (Date.now() - startTime) / 1000);
  if (localServer) localServer.close();

  durations.sort((a, b) => a - b);
  const sum = durations.reduce((acc, v) => acc + v, 0);
  const avg = durations.length ? sum / durations.length : 0;
  const min = durations.length ? durations[0] : 0;
  const max = durations.length ? durations[durations.length - 1] : 0;
  const p95 = durations.length ? durations[Math.floor(durations.length * 0.95)] : 0;
  const rps = totalReqs / actualSec;
  const failRate = totalReqs ? (failedReqs / totalReqs) * 100 : 0;

  const summary = `
================ Baseline Load Test Summary ================
Virtual Users (VUs) : ${VUS}
Duration            : ${actualSec.toFixed(1)}s
Target URL          : ${targetUrl}
Total Requests      : ${totalReqs}
Requests/sec (RPS)  : ${rps.toFixed(2)} req/sec
Error Rate          : ${failRate.toFixed(2)}%

Response Time:
  Average : ${avg.toFixed(2)} ms
  Min     : ${min.toFixed(2)} ms
  Max     : ${max.toFixed(2)} ms
  P95     : ${p95.toFixed(2)} ms
============================================================
`;
  console.log(summary);

  fs.mkdirSync(path.dirname(OUT_MD), { recursive: true });
  fs.writeFileSync(
    OUT_MD,
    `# Baseline Load Test Summary\n\n- **Virtual Users (VUs):** ${VUS}\n- **Duration:** ${actualSec.toFixed(1)}s\n- **Target URL:** \`${targetUrl}\`\n- **Total Requests:** ${totalReqs}\n- **Requests per second (RPS):** ${rps.toFixed(2)} req/sec\n- **Error Rate:** ${failRate.toFixed(2)}%\n\n## Response Time\n- **Average:** ${avg.toFixed(2)} ms\n- **Min:** ${min.toFixed(2)} ms\n- **Max:** ${max.toFixed(2)} ms\n- **P95:** ${p95.toFixed(2)} ms\n`,
    'utf8'
  );
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
