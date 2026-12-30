# Release v1.0.365 — High-level diagnostics and feature hardening

## Implemented
- Introduced Diagnostics Framework 2.0.0 in Admin Command Centre.
- Added stable diagnostic IDs, subsystem categories, severity, application layer, impact descriptions, remediation guidance, timestamps and per-check duration.
- Added a 25-second timeout guard to individual diagnostic checks so one stalled integration does not indefinitely block the report.
- Added a weighted health score, critical-failure count, subsystem coverage summary and machine-readable recommendations.
- Expanded live browser-side coverage checks for one-to-one navigation/panel mapping, Resources links, Analytics components, Weekly Report controls and Help & Support content.
- Expanded the PDF report with health score, severity, layer, impact and remediation details; JSON export carries the full structured report.
- Aligned package, API health release and service-worker cache to v1.0.365 / v365.
- Updated obsolete navigation regression tests to match the current dashboard-preserving navigation implementation and included them in the build chain.
- Retained the v365 daily GS + CA 10 + 5 repair and all existing CSAT, question-bank, student history, encryption and admin workflows.

## Validation
- `node scripts/validate-build.mjs` — passed.
- `npm run build` — passed.
- All 130 `scripts/test*.mjs` test files — passed individually.
- ZIP CRC/integrity — passed.

## Limits
- No live production credentials or services were accessed.
- Gemini generation, Google Apps Script/Sheets, Telegram, Calendar, passkeys, two-student data isolation and Netlify staging remain live integration checks.
- A clean `npm ci` was not possible because no lockfile is present and npm registry metadata was not cached in the offline environment. No fabricated lockfile was added.
- Diagnostic checks are read-only except for the existing small Gemini live probe, which may consume a small amount of API quota.
