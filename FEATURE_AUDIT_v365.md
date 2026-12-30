# UPSC Study Website — Feature audit v1.0.365

## Overall result
- Static implementation validation: PASS (536 project files checked).
- Complete `npm run build`: PASS.
- Regression scripts: 130/130 PASS when invoked individually; all are covered by the build chain or explicitly included as current navigation/diagnostics checks.
- ZIP integrity: verified after packaging.
- Live production certification: pending; no production credentials/services were accessed.

## One-to-one feature status

| Feature | Source / regression result | Live runtime |
|---|---|---|
| Dashboard | PASS — dashboard preservation/navigation tests | Not tested |
| Syllabus | PASS — syllabus quality checks | Not tested |
| Subject Tracker | PASS — JSON sync checks | Not tested |
| Study Plan | PASS — 144-day import/calendar/PDF checks | Not tested |
| Daily Concept MCQ | PASS — 10 GS + 5 CA, independent claims, numbering and readiness | Not tested |
| Resources | PASS — v365 runtime URL/label diagnostic added | External URLs not probed |
| Daily Study Log | PASS — checklist read/save/history/recovery contracts | Not tested |
| Study Timer | PASS — timer logger and weekly summary contracts | Not tested |
| MRI Evaluator | PASS — RCA, edit/save, validation and recovery tests | Not tested |
| GS Mock Analyser | PASS — mock engine and paper-style tests | Not tested |
| CSAT Mock Analyser | PASS — CSAT analysis and reconciliation tests | Not tested |
| Error Lab | PASS — private record, read/edit/retry preservation tests | Not tested |
| CSAT Daily Practice | PASS — 40-question bank, import and passage rendering tests | Not tested |
| PYQ Tracker | PASS — PYQ JSON import and classification tests | Not tested |
| Revision Planner | PASS — readiness/revision and plan tests | Not tested |
| Question Bank | PASS — import, validation, activation and retrieval tests | Not tested |
| Calendar | PASS — sync lock, event manifest and clear-control tests | Not tested |
| Insights & Analytics | PASS — readiness and calculation regression; component diagnostic added | Real student data not tested |
| Performance Trends | Source present; covered by analytics module/component checks | Historical chart runtime not tested |
| Root Cause Insights | PASS — MRI RCA and central issue ledger tests | Not tested |
| Topic-wise Analysis | Source present; analytics structure check added | Real student data not tested |
| Weekly Report | PASS — weekly report endpoint and UI controls diagnostic | Actual report delivery not tested |
| Records & Backups | PASS — encrypted-record validation and storage safeguards | Live backup/restore not tested |
| Settings & Profile | PASS — settings and passkey resilience contracts | Real sign-in not tested |
| Help & Support | PASS — content/control integrity diagnostic added | Support submission not tested |
| Admin Command Centre | PASS — admin operations and diagnostics regression suite | Live admin role not tested |
| Sign Out | PASS — logout/auth endpoint implementation validation | Browser session not tested |

## v365 diagnostics framework
- Framework version: 2.0.0.
- Stable diagnostic IDs.
- Per-check severity, layer, impact and remediation.
- Per-check timestamps and duration.
- 25-second per-check timeout guard.
- Overall weighted health score and critical failure count.
- Category coverage and structured remediation recommendations.
- Added runtime checks for navigation-to-panel mapping, Resources links, Analytics components, Weekly Report controls and Help & Support content.
- PDF and JSON reports include the structured diagnostic evidence.
- Release and service-worker cache identifiers aligned to 1.0.365 / v365.

## Remaining external release gates
1. `npm ci` in a network-enabled Node 22 environment. No lockfile was available and npm registry metadata was not cached offline; no fake lockfile was created.
2. Staging Netlify deploy and Apps Script Web App deployment.
3. Live Gemini, Google Sheets, Calendar and Telegram checks.
4. Two-student isolation and account-scoped history test.
5. Browser-level passkey login, logout and backup/restore tests.

No production student records, spreadsheet data, encryption salt or credentials were modified during this source audit.
