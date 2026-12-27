# UPSC Study Website v287 — MRI Reliability and Validation Hardening

## Changes
- Added a stable MRI idempotency key derived from the exact submitted payload. The opaque key is retained in session storage so a retry after a timeout/page refresh in the same browser session reuses the original key.
- The Apps Script `saveRecord` endpoint already supported idempotency keys and duplicate acknowledgements; the MRI frontend now uses that existing backend contract. No spreadsheet schema migration is required.
- MRI attempted/correct counts now require whole numbers for GS and CSAT. CSAT section counts retain their whole-number and reconciliation checks.
- MRI test names are trimmed and whitespace-only names are rejected. Test dates are checked as real calendar dates, not merely non-empty strings.
- RCA validation now reports duplicate question numbers explicitly and explains the mapping totals.
- Added v287 regression tests for frontend/backend idempotency wiring and validation.
- Removed the stray `test.tmp` file and advanced the service-worker cache to v287.
- Preserved existing dashboards, navigation, student records, question banks, authentication, and Apps Script data structures.

## Validation
- `npm run build` passed, including the complete configured regression suite and the new v287 MRI tests.
- Static validator checked 402 project files and JavaScript/Apps Script syntax.
- ZIP integrity check passed after packaging.
- No live Netlify, Telegram, Gemini, Apps Script or Google Sheets requests were made. Browser-based end-to-end interactions and production integrations therefore remain to be verified after deployment.

## Dependency lockfile
- A `package-lock.json` was not generated: the package registry was unreachable during this build environment's lockfile attempt, and the required dependency metadata was not available in the local npm cache. Do not treat this release as having a reproducible `npm ci` lock yet. Generate and review the lockfile in a network-enabled build environment before enforcing `npm ci`.

## Deployment
1. Deploy the contents of this release to Netlify.
2. No Apps Script redeployment is required for the MRI frontend change because the existing `saveRecord` endpoint already validates and handles idempotency keys.
3. Hard-refresh the website or clear the site's service-worker cache if an older UI remains visible.
4. Test a new GS MRI save, a new CSAT MRI save, a deliberately invalid decimal count, an invalid date, and a simulated timeout followed by retry. The timeout retry should produce one record, not two.
5. Test Telegram login, Gemini generation, notifications, calendar sync and spreadsheet persistence against the live deployment with authorized test accounts.
