/**
 * k6 Baseline Load Test
 * Simulates 100 concurrent virtual users running continuously for 1 minute.
 *
 * Run:
 *   k6 run security-tests/load/load-test.js
 *   k6 run -e BASE_URL=http://localhost:3000 security-tests/load/load-test.js
 */

import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

export const options = {
  vus: 100,
  duration: '1m',
  thresholds: {
    http_req_failed: ['rate<0.01'],     // < 1% failed requests
    http_req_duration: ['p(95)<1500'],  // 95% of requests under 1500ms
  },
};

export default function () {
  const res = http.get(`${BASE_URL}/`);

  check(res, {
    'status is 200': (r) => r.status === 200,
    'response time < 1500ms': (r) => r.timings.duration < 1500,
  });

  // Short think time so 100 VUs generate thousands of requests over 1 minute
  sleep(0.2);
}

export function handleSummary(data) {
  const reqs = data.metrics.http_reqs?.values || {};
  const dur = data.metrics.http_req_duration?.values || {};
  const failed = data.metrics.http_req_failed?.values || {};

  const rps = (reqs.rate || 0).toFixed(2);
  const totalReqs = reqs.count || 0;
  const avgMs = (dur.avg || 0).toFixed(2);
  const minMs = (dur.min || 0).toFixed(2);
  const maxMs = (dur.max || 0).toFixed(2);
  const p95Ms = (dur['p(95)'] || 0).toFixed(2);
  const failRate = ((failed.rate || 0) * 100).toFixed(2);

  const report = `
================ Baseline Load Test Summary ================
Virtual Users (VUs) : 100
Duration            : 1m
Target URL          : ${BASE_URL}
Total Requests      : ${totalReqs}
Requests/sec (RPS)  : ${rps} req/sec
Error Rate          : ${failRate}%

Response Time:
  Average : ${avgMs} ms
  Min     : ${minMs} ms
  Max     : ${maxMs} ms
  P95     : ${p95Ms} ms
============================================================
`;

  const md = `# Baseline Load Test Summary

- **Virtual Users (VUs):** 100
- **Duration:** 1 minute
- **Target URL:** \`${BASE_URL}\`
- **Total Requests:** ${totalReqs}
- **Requests per second (RPS):** ${rps} req/sec
- **Error Rate:** ${failRate}%

## Response Time
- **Average:** ${avgMs} ms
- **Min:** ${minMs} ms
- **Max:** ${maxMs} ms
- **P95:** ${p95Ms} ms
`;

  return {
    stdout: report,
    'Vulnerability Test Results/load-test-summary.md': md,
    'Vulnerability Test Results/load-test-summary.json': JSON.stringify(data, null, 2),
  };
}
