/**
 * Security Assessment Report & Excel Workbook Generator
 * Produces:
 *   Vulnerability Test Results/security-review.md
 *   Vulnerability Test Results/executive-summary.md
 *   Vulnerability Test Results/dependency-report.md
 *   Vulnerability Test Results/endpoint-inventory.xlsx
 *   Vulnerability Test Results/findings.xlsx
 */

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT_DIR = path.resolve(__dirname, '../..');
const OUT_DIR = path.join(ROOT_DIR, 'Vulnerability Test Results');
fs.mkdirSync(OUT_DIR, { recursive: true });

const FINDINGS = [
  {
    id: 'SEC-001',
    severity: 'Critical',
    type: 'Hardcoded Credentials & Client-Side Auth Bypass',
    filePath: 'app/src/main/java/com/example/pulseguard/ui/screens/LoginScreen.kt (L258-L260)',
    endpoint: 'Client Auth / AdminScreen Navigation',
    description:
      'Plaintext admin credentials ("admin@pulseguard.com" / "admin123") are hardcoded directly in Kotlin UI code and grant immediate admin access via onAdminLogin() without server-side verification.',
    exploitationScenario:
      'An attacker decompiles the APK with jadx/apktool, extracts the hardcoded credentials, and logs into the Admin Portal with full administrative privileges.',
    impact:
      'Complete administrative authentication bypass, unauthorized internship creation/deletion, and exposure of student application data.',
    fix:
      'Remove hardcoded admin checks from client code. Authenticate via Firebase Auth / backend IdP and enforce admin privileges using server-verified Firebase Custom Claims and Firestore Security Rules.',
  },
  {
    id: 'SEC-002',
    severity: 'Critical',
    type: 'Broken Access Control & Client-Side Trust Assumption',
    filePath: 'webapp/app.js (L80-L126, L219-L245)',
    endpoint: 'Web Frontend /localStorage (if_user)',
    description:
      'The web frontend grants isAdmin: true solely by checking if the entered email equals "admin@pulseguard.com" or "admin@internshipfinder.com" without password verification or a backend session token, and persists currentUser in localStorage.',
    exploitationScenario:
      'Any user can enter the admin email (or set {"isAdmin":true} in localStorage key if_user via DevTools) to unlock the Admin Portal UI and perform privileged actions.',
    impact:
      'Trivial vertical privilege escalation to portal administrator without credentials.',
    fix:
      'Replace client-side auth simulation with server-side authentication (e.g., Firebase Auth / JWT via HTTPS API) and never trust client-stored role flags for authorization.',
  },
  {
    id: 'SEC-003',
    severity: 'High',
    type: 'DOM-Based / Stored Cross-Site Scripting (XSS)',
    filePath: 'webapp/app.js (L350-L390, L490, L597, L689)',
    endpoint: 'Web Frontend DOM Rendering',
    description:
      'Multiple UI renderers (createFeaturedCard, createInternshipCard, openDetailModal, and admin tables) interpolate internship and applicant fields directly into innerHTML template strings without HTML escaping.',
    exploitationScenario:
      'If an attacker submits a malicious internship title or applicant name containing HTML/script event handlers, it executes in the browser of any student or admin viewing that card.',
    impact:
      'Session/localStorage theft, unauthorized UI actions on behalf of victims, and content spoofing.',
    fix:
      'Use textContent / createElement instead of innerHTML for untrusted data, or sanitize all interpolated strings with DOMPurify before rendering.',
  },
  {
    id: 'SEC-004',
    severity: 'High',
    type: 'Missing Client-Side Auth Guard & Externalized RBAC on Firestore Writes',
    filePath: 'app/src/main/java/com/example/pulseguard/repository/InternshipRepository.kt (L33-L54)',
    endpoint: 'Firestore collections: internships, applications',
    description:
      'applyForInternship() and addInternship() write directly to Firestore collections without verifying FirebaseAuth currentUser or admin role in repository logic, and no firestore.rules file is version-controlled in the repo.',
    exploitationScenario:
      'If Firestore Security Rules are permissive or misconfigured, any unauthenticated or non-admin client can overwrite internships or forge/read other users\' applications.',
    impact:
      'Unauthorized data modification, IDOR on applications, and data tampering.',
    fix:
      'Add strict firestore.rules to version control enforcing request.auth != null, owner-only read/write on applications, and custom-claim admin checks on internships writes.',
  },
  {
    id: 'SEC-005',
    severity: 'High',
    type: 'Committed Firebase Configuration & Unrestricted API Key',
    filePath: 'app/google-services.json (L1-L29)',
    endpoint: 'Firebase Project (pulseguard-placeholder)',
    description:
      'google-services.json containing mobilesdk_app_id and api_key is committed to the repository. While placeholder-named, committing Firebase config without Android package/SHA-1 API key restrictions risks abuse if replaced with production keys.',
    exploitationScenario:
      'An attacker extracts the API key from the repository or APK and invokes Firebase Auth/Firestore endpoints from an unauthorized client.',
    impact:
      'Quota exhaustion, unauthorized project enumeration, or billing abuse.',
    fix:
      'Restrict the Firebase API key in Google Cloud Console to the exact Android package name and signing SHA-1/SHA-256 certificate, and inject environment-specific configs via CI secrets.',
  },
  {
    id: 'SEC-006',
    severity: 'Medium',
    type: 'Exported Secondary Activity Without Permission Guard',
    filePath: 'app/src/main/AndroidManifest.xml (L36-L39)',
    endpoint: 'Android Component: com.example.pulseguard.MainActivity',
    description:
      'MainActivity is declared with android:exported="true" without an intent-filter or android:permission attribute.',
    exploitationScenario:
      'A malicious third-party app installed on the same device can launch MainActivity directly via an explicit Intent, bypassing MainInternshipActivity/LoginScreen.',
    impact:
      'Unauthorized internal activity launch and potential authentication/screen flow bypass.',
    fix:
      'Set android:exported="false" on MainActivity unless external apps explicitly need to launch it, or protect it with a signature-level permission.',
  },
  {
    id: 'SEC-007',
    severity: 'Medium',
    type: 'Android Auto-Backup Enabled',
    filePath: 'app/src/main/AndroidManifest.xml (L10)',
    endpoint: 'Android Application Manifest',
    description:
      'android:allowBackup="true" is set on the application tag, allowing ADB backup or cloud backup extraction of SharedPreferences and app-private files unless excluded.',
    exploitationScenario:
      'An attacker with physical USB debugging access runs adb backup to extract local preferences or cached session state.',
    impact:
      'Local sensitive data exposure.',
    fix:
      'Set android:allowBackup="false" or explicitly exclude sensitive preferences/databases in res/xml/backup_rules.xml and res/xml/data_extraction_rules.xml.',
  },
  {
    id: 'SEC-008',
    severity: 'Medium',
    type: 'Verbose Internal Exception Exposure in Auth UI',
    filePath: 'app/src/main/java/com/example/pulseguard/viewmodel/AuthViewModel.kt (L30, L44)',
    endpoint: 'Firebase Auth Login / SignUp',
    description:
      'AuthViewModel assigns result.exceptionOrNull()?.message directly to _error, displaying raw SDK/network exception strings to the end user.',
    exploitationScenario:
      'An attacker probes login/signup with malformed inputs to observe internal Firebase error codes, account existence hints, or network stack details.',
    impact:
      'Account enumeration and internal implementation detail leakage.',
    fix:
      'Map exceptions to generic, user-friendly error messages (e.g., "Invalid email or password") and log technical details only in secure crash reporting.',
  },
  {
    id: 'SEC-009',
    severity: 'Low',
    type: 'Weak Non-Cryptographic Identifier & Random Generation',
    filePath: 'app/src/main/java/com/example/pulseguard/ScraperWorker.java (L37); ApplicationRepository.kt (L14)',
    endpoint: 'Background Worker / In-Memory Repository',
    description:
      'ApplicationRepository generates application IDs using System.currentTimeMillis().toString(), and ScraperWorker uses Math.random().',
    exploitationScenario:
      'Predictable timestamp-based IDs allow trivial enumeration of application records if ever exposed via an API.',
    impact:
      'Predictable resource identifiers (IDOR facilitator) and potential ID collisions under concurrent requests.',
    fix:
      'Use java.util.UUID.randomUUID().toString() for resource IDs and SecureRandom for any security-sensitive randomness.',
  },
  {
    id: 'SEC-010',
    severity: 'Low',
    type: 'Outdated Test Dependencies & Missing Security CI Controls',
    filePath: 'package.json (L8-L20)',
    endpoint: 'Build & Test Pipeline',
    description:
      'Root package.json pins older major/minor ranges (selenium-webdriver ^4.15.0, chromedriver ^124.0.0) and references security-tests/dast/zap-scan.sh which is not present.',
    exploitationScenario:
      'Unmaintained dev/test dependencies introduce transitive vulnerabilities and lack of automated SAST/SCA gates allows regressions into main.',
    impact:
      'Supply-chain risk in CI/developer environments and undetected regressions.',
    fix:
      'Update dependencies, commit lockfiles, and enforce automated SAST/SCA/secret scanning via .github/workflows/security-review.yml.',
  },
];

const ENDPOINTS = [
  {
    endpoint: '/internships',
    method: 'GET',
    authRequired: 'Not Enforced in Interface (Bearer/API Key Recommended)',
    roles: 'Student, Admin',
    filePath: 'app/src/main/java/com/example/pulseguard/api/InternshipApiService.kt',
    notes: 'Query params: role, location. Retrofit REST contract; no backend implementation in repo.',
  },
  {
    endpoint: 'Firebase Auth: signInWithEmailAndPassword',
    method: 'POST (SDK)',
    authRequired: 'Public (Credentials)',
    roles: 'Student, Admin',
    filePath: 'app/src/main/java/com/example/pulseguard/repository/AuthRepository.kt',
    notes: 'Authenticates user via Firebase Auth.',
  },
  {
    endpoint: 'Firebase Auth: createUserWithEmailAndPassword',
    method: 'POST (SDK)',
    authRequired: 'Public (Registration)',
    roles: 'Student',
    filePath: 'app/src/main/java/com/example/pulseguard/repository/AuthRepository.kt',
    notes: 'Creates new student account via Firebase Auth.',
  },
  {
    endpoint: 'Firebase Auth: signOut',
    method: 'LOCAL / SDK',
    authRequired: 'Authenticated',
    roles: 'Student, Admin',
    filePath: 'app/src/main/java/com/example/pulseguard/repository/AuthRepository.kt',
    notes: 'Clears client Firebase session.',
  },
  {
    endpoint: 'Firestore: collection("internships") [Snapshot]',
    method: 'GET / LISTEN (SDK)',
    authRequired: 'Depends on Firestore Rules (Not in Repo)',
    roles: 'Student, Admin',
    filePath: 'app/src/main/java/com/example/pulseguard/repository/InternshipRepository.kt',
    notes: 'Real-time listener for internship listings.',
  },
  {
    endpoint: 'Firestore: collection("internships").set()',
    method: 'POST / PUT (SDK)',
    authRequired: 'Admin (Not Enforced in Client Repo)',
    roles: 'Admin',
    filePath: 'app/src/main/java/com/example/pulseguard/repository/InternshipRepository.kt',
    notes: 'Publishes new or updated internship document.',
  },
  {
    endpoint: 'Firestore: collection("applications").set()',
    method: 'POST / PUT (SDK)',
    authRequired: 'Authenticated (Not Enforced in Client Repo)',
    roles: 'Student',
    filePath: 'app/src/main/java/com/example/pulseguard/repository/InternshipRepository.kt',
    notes: 'Submits student internship application.',
  },
  {
    endpoint: 'Web UI: #loginForm (Simulated Auth)',
    method: 'Client JS Event',
    authRequired: 'Public',
    roles: 'Student, Admin (Email-based)',
    filePath: 'webapp/app.js',
    notes: 'Client-only simulated login storing user in localStorage (if_user).',
  },
  {
    endpoint: 'Web UI: #signupForm (Simulated Registration)',
    method: 'Client JS Event',
    authRequired: 'Public',
    roles: 'Student',
    filePath: 'webapp/app.js',
    notes: 'Client-only simulated signup storing user in localStorage.',
  },
  {
    endpoint: 'Web UI: #postInternshipForm (Simulated Admin Create)',
    method: 'Client JS Event',
    authRequired: 'Client-side isAdmin flag only',
    roles: 'Admin',
    filePath: 'webapp/app.js',
    notes: 'Adds internship to localStorage (if_internships).',
  },
];

const DEPENDENCIES = [
  {
    pkg: 'com.squareup.retrofit2:retrofit',
    version: '2.11.0',
    ecosystem: 'Gradle (Android)',
    severity: 'Low',
    status: 'Current (Check transitive OkHttp/Gson)',
    cve: 'None known in 2.11.0',
    recommendation: 'Keep updated and enable HTTPS + certificate pinning.',
  },
  {
    pkg: 'com.squareup.okhttp3:okhttp',
    version: '4.12.0',
    ecosystem: 'Gradle (Android)',
    severity: 'Low',
    status: 'Current 4.x',
    cve: 'None known in 4.12.0',
    recommendation: 'Enforce TLS 1.2+ and CertificatePinner for production APIs.',
  },
  {
    pkg: 'com.google.firebase:firebase-bom',
    version: '33.1.0',
    ecosystem: 'Gradle (Android)',
    severity: 'Medium',
    status: 'Outdated (Newer BOMs available)',
    cve: 'Review Firebase Auth/Firestore SDK advisories',
    recommendation: 'Upgrade firebase-bom to latest stable 33.x+ release.',
  },
  {
    pkg: 'androidx.work:work-runtime',
    version: '2.9.1 / 2.10.0',
    ecosystem: 'Gradle (Android)',
    severity: 'Low',
    status: 'Dual declaration (build.gradle.kts vs libs.versions.toml)',
    cve: 'None',
    recommendation: 'Consolidate to libs.work.runtime in app/build.gradle.kts.',
  },
  {
    pkg: 'selenium-webdriver',
    version: '^4.15.0 (root) / ^4.27.0 (selenium-tests)',
    ecosystem: 'npm (Root / Test)',
    severity: 'Medium',
    status: 'Outdated in root package.json',
    cve: 'Transitive dependency updates in newer 4.x',
    recommendation: 'Align root package.json to ^4.27.0 and commit package-lock.json.',
  },
  {
    pkg: 'exceljs',
    version: '^4.3.0 (root)',
    ecosystem: 'npm (Root)',
    severity: 'Medium',
    status: 'Outdated / Transitive prototype-pollution advisories in older deps',
    cve: 'Check fstream/archiver transitive chain',
    recommendation: 'Upgrade to ^4.4.0 or remove unused root dependency.',
  },
  {
    pkg: 'lucide@latest (CDN)',
    version: 'latest (unpinned CDN)',
    ecosystem: 'Web CDN (webapp/index.html)',
    severity: 'Medium',
    status: 'Unpinned CDN script without SRI hash',
    cve: 'Supply-chain / CDN tampering risk',
    recommendation: 'Pin exact version and add integrity="sha384-..." crossorigin="anonymous".',
  },
];

const COUNTS = {
  Critical: FINDINGS.filter((f) => f.severity === 'Critical').length,
  High: FINDINGS.filter((f) => f.severity === 'High').length,
  Medium: FINDINGS.filter((f) => f.severity === 'Medium').length,
  Low: FINDINGS.filter((f) => f.severity === 'Low').length,
};
const TOTAL_FINDINGS = FINDINGS.length;
// Score deduction: Critical -20, High -10, Medium -5, Low -2 (floored at 0)
const SECURITY_SCORE = Math.max(
  0,
  100 - (COUNTS.Critical * 20 + COUNTS.High * 10 + COUNTS.Medium * 5 + COUNTS.Low * 2)
);

function generateMarkdownReports() {
  const dateStr = new Date().toISOString().split('T')[0];

  // 1. executive-summary.md
  const execMd = `# Executive Summary

**Project:** PulseGuard / Internship Finder (\`com.example.pulseguard\` + \`webapp/\`)  
**Assessment Date:** ${dateStr}  
**Detected Stack:** Android (Kotlin/Java, Jetpack Compose, Firebase Auth/Firestore, Retrofit/OkHttp) & Static Web Frontend (HTML/JS/CSS)  
**Backend Status:** No dedicated server-side backend source code is present in this repository; backend interactions rely on Firebase client SDKs and a Retrofit interface contract (\`InternshipApiService.kt\`).

Total Findings: ${TOTAL_FINDINGS}

Critical: ${COUNTS.Critical}
High: ${COUNTS.High}
Medium: ${COUNTS.Medium}
Low: ${COUNTS.Low}

Most Critical Risks

1. **Hardcoded Admin Credentials & Client-Side Auth Bypass (\`SEC-001\`)** — Plaintext admin credentials (\`admin@pulseguard.com\` / \`admin123\`) are embedded in \`LoginScreen.kt\`, allowing anyone who decompiles the APK to gain administrative access.
2. **Client-Side Role Trust Without Server Verification (\`SEC-002\`)** — \`webapp/app.js\` grants \`isAdmin: true\` solely from the email string and stores the user role in \`localStorage\`, enabling trivial privilege escalation.
3. **Stored/DOM XSS & Unverified Firestore Writes (\`SEC-003\`, \`SEC-004\`)** — \`webapp/app.js\` interpolates untrusted strings into \`innerHTML\`, and \`InternshipRepository.kt\` writes to Firestore without version-controlled \`firestore.rules\`.

Overall Security Score

${SECURITY_SCORE}/100
`;
  fs.writeFileSync(path.join(OUT_DIR, 'executive-summary.md'), execMd, 'utf8');

  // 2. security-review.md
  const findingsMd = FINDINGS.map(
    (f) => `### ${f.id}: ${f.type}
- **Severity:** ${f.severity}
- **Vulnerability Type:** ${f.type}
- **File Path:** \`${f.filePath}\`
- **Endpoint:** \`${f.endpoint}\`
- **Description:** ${f.description}
- **Exploitation Scenario:** ${f.exploitationScenario}
- **Impact:** ${f.impact}
- **Recommended Fix:** ${f.fix}
`
  ).join('\n');

  const endpointRowsMd = ENDPOINTS.map(
    (e) => `| \`${e.endpoint}\` | ${e.method} | ${e.authRequired} | ${e.roles} | \`${e.filePath}\` |`
  ).join('\n');

  const reviewMd = `# Comprehensive Security Assessment Report

**Date:** ${dateStr}  
**Repository:** \`PG\` (PulseGuard / Internship Finder)

## 1. Backend & Application Discovery (Phase 1)

| Component | Detected Technology | Notes |
|---|---|---|
| Mobile Client | Android (Kotlin 2.0.21 + Java 11, Jetpack Compose, Material 3) | \`com.example.pulseguard\`, \`minSdk 26\`, \`targetSdk 35\` |
| Web Frontend | Static HTML5 / CSS3 / Vanilla JS | \`webapp/index.html\`, \`webapp/app.js\`, \`localStorage\` state |
| Backend / API | **None in repo** (Retrofit contract + Firebase BaaS) | \`InternshipApiService.kt\` defines \`GET internships\`; Firebase Auth/Firestore used directly |
| Authentication | Firebase Auth (Android) + Simulated Auth (Web) | Hardcoded admin check in \`LoginScreen.kt\` and \`webapp/app.js\` |
| Authorization | Client-side role checks (\`isAdmin\`) | No \`firestore.rules\` in repo |
| Networking | Retrofit 2.11.0 + OkHttp 4.12.0 | No certificate pinning configured |
| Background Jobs | WorkManager (\`ScraperWorker.java\`) + FCM | Mocked random check (\`Math.random()\`) |

## 2. API & Endpoint Inventory (Phase 2)

| Endpoint | HTTP Method | Authentication Required | Expected Roles | Controller/File Path |
|---|---|---|---|---|
${endpointRowsMd}

## 3. SAST Security Findings (Phase 3 & 6)

${findingsMd}

## 4. Dynamic Application Security Testing (DAST) Status (Phase 4)

- **Status:** Skipped (No live backend API URL running in this workspace; \`webapp/\` is a static client-side app and \`InternshipApiService.kt\` has no server implementation in this repo).
- **CI Integration:** \`security-tests/scripts/api-security-check.sh\` is wired into \`.github/workflows/security-review.yml\` to run non-destructive header, CORS, auth, and error-leakage probes automatically whenever \`API_BASE_URL\` is configured.
`;
  fs.writeFileSync(path.join(OUT_DIR, 'security-review.md'), reviewMd, 'utf8');

  // 3. dependency-report.md
  const depRowsMd = DEPENDENCIES.map(
    (d) =>
      `| \`${d.pkg}\` | ${d.version} | ${d.ecosystem} | ${d.severity} | ${d.cve} | ${d.recommendation} |`
  ).join('\n');

  const depMd = `# Dependency & Supply-Chain Security Report

**Assessment Date:** ${dateStr}  
**Scanners Configured in CI:** Trivy, Semgrep, Gitleaks, GitHub Dependency Review

## Dependency Inventory & Findings

| Package | Version | Ecosystem | Severity | Known CVE / Risk | Recommendation |
|---|---|---|---|---|---|
${depRowsMd}

## Key Supply-Chain Recommendations
1. Pin \`https://unpkg.com/lucide@latest\` in \`webapp/index.html\` to an exact version with a Subresource Integrity (\`integrity\` + \`crossorigin\`) attribute.
2. Upgrade \`firebase-bom\` in \`gradle/libs.versions.toml\` and consolidate duplicate \`work-runtime\` declarations in \`app/build.gradle.kts\`.
3. Align root \`package.json\` test dependencies and commit lockfiles for reproducible builds.
`;
  fs.writeFileSync(path.join(OUT_DIR, 'dependency-report.md'), depMd, 'utf8');
}

// --- Pure-Node XLSX Builder ---
function escXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function colName(idx) {
  let s = '';
  let n = idx + 1;
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

function cellXml(ref, val, styleId = 0) {
  if (val && typeof val === 'object' && val.f) {
    return `<c r="${ref}" s="${styleId}"><f>${escXml(val.f)}</f></c>`;
  }
  if (typeof val === 'number') {
    return `<c r="${ref}" s="${styleId}"><v>${val}</v></c>`;
  }
  return `<c r="${ref}" t="inlineStr" s="${styleId}"><is><t xml:space="preserve">${escXml(val ?? '')}</t></is></c>`;
}

function buildSheetXml(rows, colWidths, options = {}) {
  const colsXml = colWidths
    .map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`)
    .join('');

  const freezeXml = options.freezeTopRow
    ? '<sheetViews><sheetView tabSelected="1" workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'
    : '<sheetViews><sheetView tabSelected="1" workbookViewId="0"/></sheetViews>';

  const rowsXml = rows
    .map((row, rIdx) => {
      const rNum = rIdx + 1;
      const ht = row.height ? ` ht="${row.height}" customHeight="1"` : '';
      const cells = row.cells
        .map((c, cIdx) => {
          if (c === null || c === undefined) return '';
          const ref = `${colName(cIdx)}${rNum}`;
          const style = c && typeof c === 'object' && 's' in c ? c.s : row.defaultStyle || 0;
          const v = c && typeof c === 'object' && 'v' in c ? c.v : c;
          return cellXml(ref, v, style);
        })
        .join('');
      return `<row r="${rNum}"${ht}>${cells}</row>`;
    })
    .join('');

  const mergeXml = options.merges && options.merges.length
    ? `<mergeCells count="${options.merges.length}">${options.merges
        .map((m) => `<mergeCell ref="${m}"/>`)
        .join('')}</mergeCells>`
    : '';

  const autoFilterXml = options.autoFilter ? `<autoFilter ref="${options.autoFilter}"/>` : '';

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  ${freezeXml}
  <cols>${colsXml}</cols>
  <sheetData>${rowsXml}</sheetData>
  ${mergeXml}
  ${autoFilterXml}
</worksheet>`;
}

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[i] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function createZip(entries) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const { name, content } of entries) {
    const nameBuf = Buffer.from(name, 'utf8');
    const rawBuf = Buffer.isBuffer(content) ? content : Buffer.from(content, 'utf8');
    const compBuf = zlib.deflateRawSync(rawBuf);
    const crc = crc32(rawBuf);

    const localHdr = Buffer.alloc(30);
    localHdr.writeUInt32LE(0x04034b50, 0);
    localHdr.writeUInt16LE(20, 4);
    localHdr.writeUInt16LE(0, 6);
    localHdr.writeUInt16LE(8, 8);
    localHdr.writeUInt16LE(0, 10);
    localHdr.writeUInt16LE(0, 12);
    localHdr.writeUInt32LE(crc, 14);
    localHdr.writeUInt32LE(compBuf.length, 18);
    localHdr.writeUInt32LE(rawBuf.length, 22);
    localHdr.writeUInt16LE(nameBuf.length, 26);
    localHdr.writeUInt16LE(0, 28);
    localParts.push(localHdr, nameBuf, compBuf);

    const centralHdr = Buffer.alloc(46);
    centralHdr.writeUInt32LE(0x02014b50, 0);
    centralHdr.writeUInt16LE(20, 4);
    centralHdr.writeUInt16LE(20, 6);
    centralHdr.writeUInt16LE(0, 8);
    centralHdr.writeUInt16LE(8, 10);
    centralHdr.writeUInt16LE(0, 12);
    centralHdr.writeUInt16LE(0, 14);
    centralHdr.writeUInt32LE(crc, 16);
    centralHdr.writeUInt32LE(compBuf.length, 20);
    centralHdr.writeUInt32LE(rawBuf.length, 24);
    centralHdr.writeUInt16LE(nameBuf.length, 28);
    centralHdr.writeUInt16LE(0, 30);
    centralHdr.writeUInt16LE(0, 32);
    centralHdr.writeUInt16LE(0, 34);
    centralHdr.writeUInt16LE(0, 36);
    centralHdr.writeUInt32LE(0, 38);
    centralHdr.writeUInt32LE(offset, 42);
    centralParts.push(centralHdr, nameBuf);
    offset += localHdr.length + nameBuf.length + compBuf.length;
  }

  const centralBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralBuf, eocd]);
}

function buildSecurityWorkbook(outputPath) {
  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="1"><numFmt numFmtId="164" formatCode="0.0%"/></numFmts>
  <fonts count="5">
    <font><sz val="10"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><b/><sz val="15"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FF7F1D1D"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><name val="Calibri"/></font>
  </fonts>
  <fills count="6">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF1E293B"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF8FAFC"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF334155"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFE2E8F0"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFCBD5E1"/></left>
      <right style="thin"><color rgb="FFCBD5E1"/></right>
      <top style="thin"><color rgb="FFCBD5E1"/></top>
      <bottom style="thin"><color rgb="FFCBD5E1"/></bottom>
    </border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="12">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="2" fillId="2" borderId="1" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="3" fillId="0" borderId="0" applyFont="1"/>
    <xf numFmtId="0" fontId="4" fillId="0" borderId="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="3" borderId="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="3" borderId="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="1" fillId="4" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="4" fillId="5" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="164" fontId="0" fillId="0" borderId="1" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="164" fontId="4" fillId="5" borderId="1" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
  </cellXfs>
</styleSheet>`;

  // Sheet 1: Security Findings
  const fLast = FINDINGS.length + 1;
  const findingsRows = [
    {
      height: 28,
      defaultStyle: 1,
      cells: ['Finding ID', 'Severity', 'Vulnerability Type', 'File Path', 'Endpoint', 'Description', 'Exploitation Scenario', 'Impact', 'Recommended Fix'],
    },
    ...FINDINGS.map((f, idx) => {
      const z = idx % 2 === 1;
      const t = z ? 6 : 0;
      const c = z ? 7 : 5;
      return {
        height: 58,
        cells: [
          { v: f.id, s: c },
          { v: f.severity, s: c },
          { v: f.type, s: t },
          { v: f.filePath, s: t },
          { v: f.endpoint, s: t },
          { v: f.description, s: t },
          { v: f.exploitationScenario, s: t },
          { v: f.impact, s: t },
          { v: f.fix, s: t },
        ],
      };
    }),
  ];
  const sheet1Xml = buildSheetXml(findingsRows, [12, 12, 32, 38, 28, 48, 46, 38, 48], {
    freezeTopRow: true,
    autoFilter: `A1:I${fLast}`,
  });

  // Sheet 2: Endpoint Inventory
  const eLast = ENDPOINTS.length + 1;
  const endpointRows = [
    {
      height: 28,
      defaultStyle: 1,
      cells: ['Endpoint', 'HTTP Method', 'Authentication Required', 'Expected Roles', 'Controller / File Path', 'Security Notes'],
    },
    ...ENDPOINTS.map((e, idx) => {
      const z = idx % 2 === 1;
      const t = z ? 6 : 0;
      const c = z ? 7 : 5;
      return {
        height: 36,
        cells: [
          { v: e.endpoint, s: t },
          { v: e.method, s: c },
          { v: e.authRequired, s: t },
          { v: e.roles, s: c },
          { v: e.filePath, s: t },
          { v: e.notes, s: t },
        ],
      };
    }),
  ];
  const sheet2Xml = buildSheetXml(endpointRows, [36, 18, 34, 24, 48, 44], {
    freezeTopRow: true,
    autoFilter: `A1:F${eLast}`,
  });

  // Sheet 3: Dependency Vulnerabilities
  const dLast = DEPENDENCIES.length + 1;
  const depRows = [
    {
      height: 28,
      defaultStyle: 1,
      cells: ['Package', 'Version', 'Ecosystem', 'Severity', 'Status', 'Known CVE / Risk', 'Recommendation'],
    },
    ...DEPENDENCIES.map((d, idx) => {
      const z = idx % 2 === 1;
      const t = z ? 6 : 0;
      const c = z ? 7 : 5;
      return {
        height: 36,
        cells: [
          { v: d.pkg, s: t },
          { v: d.version, s: c },
          { v: d.ecosystem, s: c },
          { v: d.severity, s: c },
          { v: d.status, s: t },
          { v: d.cve, s: t },
          { v: d.recommendation, s: t },
        ],
      };
    }),
  ];
  const sheet3Xml = buildSheetXml(depRows, [30, 22, 20, 12, 32, 34, 44], {
    freezeTopRow: true,
    autoFilter: `A1:G${dLast}`,
  });

  // Sheet 4: Risk Summary
  const summaryRows = [
    { height: 34, cells: [{ v: 'Security Assessment - Risk Summary', s: 2 }, { v: '', s: 2 }, { v: '', s: 2 }] },
    { cells: [] },
    { cells: [{ v: 'Overall Metrics', s: 3 }] },
    { height: 22, cells: [{ v: 'Total Security Findings', s: 4 }, { v: { f: `COUNTA('Security Findings'!A2:A${fLast})` }, s: 5 }] },
    { height: 22, cells: [{ v: 'Total Endpoints / Contracts', s: 4 }, { v: { f: `COUNTA('Endpoint Inventory'!A2:A${eLast})` }, s: 5 }] },
    { height: 22, cells: [{ v: 'Total Reviewed Dependencies', s: 4 }, { v: { f: `COUNTA('Dependency Vulnerabilities'!A2:A${dLast})` }, s: 5 }] },
    { height: 22, cells: [{ v: 'Overall Security Score (/100)', s: 4 }, { v: SECURITY_SCORE, s: 5 }] },
    { cells: [] },
    { cells: [{ v: 'Findings by Severity', s: 3 }] },
    { height: 24, cells: [{ v: 'Severity', s: 8 }, { v: 'Count', s: 8 }, { v: '% of Total', s: 8 }] },
    { height: 20, cells: [{ v: 'Critical', s: 0 }, { v: { f: `COUNTIF('Security Findings'!B2:B${fLast},"Critical")` }, s: 5 }, { v: { f: 'B11/$B$4' }, s: 10 }] },
    { height: 20, cells: [{ v: 'High', s: 0 }, { v: { f: `COUNTIF('Security Findings'!B2:B${fLast},"High")` }, s: 5 }, { v: { f: 'B12/$B$4' }, s: 10 }] },
    { height: 20, cells: [{ v: 'Medium', s: 0 }, { v: { f: `COUNTIF('Security Findings'!B2:B${fLast},"Medium")` }, s: 5 }, { v: { f: 'B13/$B$4' }, s: 10 }] },
    { height: 20, cells: [{ v: 'Low', s: 0 }, { v: { f: `COUNTIF('Security Findings'!B2:B${fLast},"Low")` }, s: 5 }, { v: { f: 'B14/$B$4' }, s: 10 }] },
    { height: 22, cells: [{ v: 'Total', s: 9 }, { v: { f: 'SUM(B11:B14)' }, s: 9 }, { v: { f: 'SUM(C11:C14)' }, s: 11 }] },
  ];
  const sheet4Xml = buildSheetXml(summaryRows, [36, 20, 18], { merges: ['A1:C1'] });

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-officedocument.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/worksheets/sheet3.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/worksheets/sheet4.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
</Types>`;

  const relsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

  const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="Security Findings" sheetId="1" r:id="rId1"/>
    <sheet name="Endpoint Inventory" sheetId="2" r:id="rId2"/>
    <sheet name="Dependency Vulnerabilities" sheetId="3" r:id="rId3"/>
    <sheet name="Risk Summary" sheetId="4" r:id="rId4"/>
  </sheets>
</workbook>`;

  const workbookRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet3.xml"/>
  <Relationship Id="rId4" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet4.xml"/>
  <Relationship Id="rId5" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  const zipBuf = createZip([
    { name: '[Content_Types].xml', content: contentTypesXml },
    { name: '_rels/.rels', content: relsXml },
    { name: 'xl/workbook.xml', content: workbookXml },
    { name: 'xl/_rels/workbook.xml.rels', content: workbookRelsXml },
    { name: 'xl/styles.xml', content: stylesXml },
    { name: 'xl/worksheets/sheet1.xml', content: sheet1Xml },
    { name: 'xl/worksheets/sheet2.xml', content: sheet2Xml },
    { name: 'xl/worksheets/sheet3.xml', content: sheet3Xml },
    { name: 'xl/worksheets/sheet4.xml', content: sheet4Xml },
  ]);

  fs.writeFileSync(outputPath, zipBuf);
}

generateMarkdownReports();
buildSecurityWorkbook(path.join(OUT_DIR, 'findings.xlsx'));
buildSecurityWorkbook(path.join(OUT_DIR, 'endpoint-inventory.xlsx'));

console.log(`Generated security reports in ${OUT_DIR}`);
console.log(`CRITICAL_COUNT=${COUNTS.Critical}`);
if (process.env.GITHUB_OUTPUT) {
  fs.appendFileSync(process.env.GITHUB_OUTPUT, `critical_count=${COUNTS.Critical}\n`);
}
