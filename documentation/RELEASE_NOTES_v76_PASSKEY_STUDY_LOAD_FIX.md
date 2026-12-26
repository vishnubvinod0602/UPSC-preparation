# v76 — Passkey Study-Record Loading Fix

## Reported issue
After a successful passkey verification, the website displayed:

> Your passkey was verified, but your study records could not be loaded. Cannot set properties of null (setting 'innerHTML')

## Root cause addressed
The authenticated refresh path called multiple dashboard renderers as one uninterrupted operation. A renderer that attempted to update an optional or legacy dashboard element that was not present could throw a null-element exception. That presentation-layer exception then bubbled into `refreshAll({throwOnError:true})` and was incorrectly reported as a study-record loading failure.

## Changes
- Added `safeRenderPanel()` so each dashboard section renders independently.
- Separated the MRI analytics and redesigned reference dashboard renderers from the legacy dashboard renderer. A legacy panel failure can no longer prevent the newer dashboard from rendering.
- Added presence checks around optional dashboard summary, schedule, adherence, reminders, recent-activity and MRI summary targets.
- Kept actual API, record-fetch and decryption failures on the existing error path; these are not silently converted into successful loads.
- No Apps Script/backend data schema change was required for this frontend null-DOM exception.

## Validation
- `npm run build` passed: static implementation validation and calendar-sync lock protocol checks.
- All three inline JavaScript blocks passed `node --check`.
- Renderer-isolation and optional-target guard assertions passed.
- ZIP integrity passed; 129 files included.
- No live Telegram authentication, Apps Script, Google Sheets, browser or production deployment test was performed.

## Deployment
Deploy this website ZIP to the existing Netlify site. No Apps Script redeployment is required for this specific frontend fix. If the same error remains after deployment, capture the browser console stack trace because a separate runtime path may be involved.
