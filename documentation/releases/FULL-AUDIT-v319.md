# Full Source Audit — UPSC Study Website v319

## Audit scope
Reviewed the complete v318 source archive and ran the repository's existing regression suite. Coverage includes frontend/build integrity, Netlify API routes, Gemini multi-account rotation and diagnostic endpoint, Apps Script syntax and API mappings, admin diagnostics, study-plan/checklist, storage, PYQ, reports, timer, passkeys and service-worker cache versioning.

## Findings corrected
1. **Calendar diagnostic response mismatch:** the Netlify API wraps the Apps Script result under `calendarDiagnostics`. The browser diagnostic previously read the wrapper as though the inner fields were at the top level, causing false warnings. It now unwraps and checks the actual payload, including shared and saved student calendar accessibility.
2. **Notification readiness false-positive:** readable settings could be marked healthy even when Telegram credentials or recipient destinations were missing. This now returns a warning.
3. **Gemini timeout coverage:** the per-account timeout previously ended when response headers arrived, not when the response body had been parsed. The timeout now covers body reading and preserves abort classification.
4. **Service-worker cache:** advanced to v319 to refresh deployed clients.

## Automated verification
- Full `npm run build`: PASS (all existing and new regression tests).
- `node scripts/validate-build.mjs`: PASS; 461 project files checked.
- `node backend/apps-script/apps-script-syntax-check.js`: PASS.
- `node --check netlify/functions/api.mjs`: PASS.
- `node scripts/test-v318-expanded-system-diagnostics.mjs`: PASS.
- `node scripts/test-v319-diagnostic-corrections.mjs`: PASS.
- ZIP integrity: PASS.

## Not verified by this source-only audit
No live calls were made to Netlify, deployed Google Apps Script, Google Sheets, Google Calendar, Telegram or Gemini. Therefore actual credentials, quotas, deployment URLs, permissions, scheduled execution, delivery, and live student-data behaviour still need to be verified in the deployed environment. The diagnostic panel is intended to perform the relevant safe runtime checks after deployment; the Gemini check makes a small generation request per configured account.
