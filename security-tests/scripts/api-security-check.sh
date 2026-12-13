#!/usr/bin/env bash
# Non-destructive, detection-only API security checks (Phase 4 DAST).
# Usage: API_BASE_URL=https://api.example.com ./api-security-check.sh
set -euo pipefail

API_BASE_URL="${1:-${API_BASE_URL:-}}"
OUT_FILE="${2:-Vulnerability Test Results/dast-check.log}"

mkdir -p "$(dirname "$OUT_FILE")"

if [ -z "$API_BASE_URL" ]; then
  echo "[INFO] No API_BASE_URL configured. Skipping live DAST checks." | tee "$OUT_FILE"
  exit 0
fi

echo "=== Non-Destructive API Security Check: $API_BASE_URL ===" | tee "$OUT_FILE"

# 1. Security Headers & CORS Check (HEAD/GET only)
echo "[1] Checking HTTP Security Headers & CORS..." | tee -a "$OUT_FILE"
HEADERS=$(curl -sS -I -m 10 "$API_BASE_URL" || true)
for h in "Strict-Transport-Security" "Content-Security-Policy" "X-Frame-Options" "X-Content-Type-Options"; do
  if echo "$HEADERS" | grep -qi "$h"; then
    echo "  [PASS] Header present: $h" | tee -a "$OUT_FILE"
  else
    echo "  [WARN] Missing security header: $h" | tee -a "$OUT_FILE"
  fi
done

CORS_HDR=$(curl -sS -I -H "Origin: https://untrusted.example.com" -m 10 "$API_BASE_URL" | grep -i "Access-Control-Allow-Origin" || true)
if echo "$CORS_HDR" | grep -q "\*"; then
  echo "  [WARN] Wildcard CORS detected: $CORS_HDR" | tee -a "$OUT_FILE"
else
  echo "  [PASS] No wildcard CORS reflected for untrusted origin." | tee -a "$OUT_FILE"
fi

# 2. Unauthenticated Access Check (GET only, non-destructive)
echo "[2] Checking unauthenticated access to /internships..." | tee -a "$OUT_FILE"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" -m 10 "${API_BASE_URL%/}/internships" || echo "000")
echo "  GET /internships without token -> HTTP $STATUS" | tee -a "$OUT_FILE"

# 3. Error Leakage Check on Non-Existent Route
echo "[3] Checking 404 error leakage..." | tee -a "$OUT_FILE"
BODY=$(curl -sS -m 10 "${API_BASE_URL%/}/__nonexistent_security_probe__" || true)
if echo "$BODY" | grep -qiE "Exception|StackTrace|at com\.|at java\.|Traceback|SQLSyntaxError"; then
  echo "  [WARN] Potential stack trace / internal error leakage in 404 response." | tee -a "$OUT_FILE"
else
  echo "  [PASS] No obvious stack trace leaked on 404 response." | tee -a "$OUT_FILE"
fi
