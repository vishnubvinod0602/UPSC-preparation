# v1.0.354 — Complete integrated source bundle

This bundle consolidates the latest available project source through v352 and retains the accumulated website modules, Netlify functions, backend/Apps Script source, templates, documentation, and regression tests. The v1.0.354 package version is a release-bundle identifier; it does not represent a new feature implementation beyond the included source.

## Included feature areas

- UPSC Prelims study dashboard, student/admin workflows, authentication and passkey resilience.
- GS and CSAT practice flows, shared question-bank handling, daily question generation and publishing.
- Daily GS Excel import/publishing through the existing shared QBank path; 40-question pool and four 10-question student batches.
- Daily CSAT JSON import and 16-question rendering, including multiple reading-comprehension passages.
- Gemini API-key rotation/fallback, usage tracking, scheduling, deadlines and generation reliability safeguards.
- PYQ/question-bank imports, mock tests, current-affairs and study-planning workflows.
- Prelims readiness calculations, checklist/timetable tools, diagnostics and reporting.
- Central issue logging, private Error Lab record workflows, retry/edit/read paths and preservation safeguards.

## Validation status

The static validator and deployment preflight passed. Regression tests through v328 passed before the aggregate command exceeded the execution time limit; the remaining v329–v352 regression tests were run individually and passed. ZIP integrity is checked after packaging.

A clean dependency installation with a generated `package-lock.json`, a complete uninterrupted `npm run build`, and live Netlify/Apps Script staging tests have not been verified in this environment. Do not treat this bundle as deployment-certified until those checks pass on Node 22 in a network-enabled environment. No production data reset or encryption-salt replacement is included.
