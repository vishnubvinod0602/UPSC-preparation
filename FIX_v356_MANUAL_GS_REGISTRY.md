# v1.0.356 — Manual GS registry verification fix

## Reported failure
`importManualGeminiGsBank` failed during activation with `MCQ registry upsert verification failed`.

## Root cause addressed
The registry stores planner dates in a Google Sheets date column. `getValues()` can return a JavaScript `Date` object for that cell, while the upsert verification compared `String(cell)` with an ISO date such as `YYYY-MM-DD`. A valid row could therefore fail verification after the write.

## Change
- Added `geminiMcqRegistryDateKey_()` to normalize date cells from `Date` values, ISO date strings, and ISO date-time strings to `YYYY-MM-DD`.
- Applied normalization consistently to registry archive matching, upsert deduplication, post-write verification, and active pool lookup.
- Kept the registry key, question bank, student claim sheets, and prior banks intact. No cleanup/reset or claim deletion was added.
- Added `test-v356-mcq-registry-date-normalization.mjs` to the build chain.

## Tests run
- `node scripts/validate-build.mjs` — passed (518 project files).
- `node scripts/test-v346-deployment-preflight.mjs` — passed.
- `node scripts/test-v356-mcq-registry-date-normalization.mjs` — passed.
- `node scripts/test-v351-gs-qbank-and-issue-logging-preservation.mjs` — passed.
- `node scripts/test-v352-error-lab-preservation.mjs` — passed.
- ZIP integrity — passed.

## Deployment required
This fix is in `backend/apps-script/Google_Apps_Script_Backend.gs`. It will not affect the live site until the updated Apps Script backend is deployed as a new version. Deploy the backend first, then retry the same manual GS Excel import. Do not delete the registry sheet, question bank, claims, or change encryption settings.

A full production release gate still requires a clean `npm ci`, full build in the deployment environment, and live staging tests. These were not performed as part of this targeted fix.
