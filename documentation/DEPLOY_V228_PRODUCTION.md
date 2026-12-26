# UPSC Prelims Studio v228 — Production deployment

## What this release fixes
- CSAT practice now works on both CSAT planner days (10-question set) and GS planner days (4-question follow-up).
- The server determines the actual planner mode; the browser no longer assumes every standalone CSAT practice request is a 10-question set.
- The CSAT page description now matches the published planner mode.
- Dashboard cards and grids use compact sizing to remove unnecessary blank vertical space.
- GS and CSAT continue to use the same `GEMINI_API_KEY`; `GEMINI_CSAT_API_KEY` is not required.

## Netlify deployment
1. Back up the existing site and environment variables.
2. Extract the ZIP and deploy the **contents of the `v228/` project root** to the existing Netlify site. (The folder name is retained from the prior project; the release itself is v228.)
3. Preserve `APPS_SCRIPT_URL`, `NETLIFY_API_SECRET`, `SESSION_SECRET`, `GEMINI_API_KEY`, `GEMINI_MODEL`, and existing Telegram/OIDC/WebAuthn settings.
4. Do not add a separate CSAT API key. `GEMINI_CSAT_MODEL` remains optional; omit it to use `GEMINI_MODEL` for both GS and CSAT.
5. Trigger a production deploy. The service-worker cache is bumped to v228 so clients refresh the updated HTML.

## Google Apps Script
No Apps Script schema change is required for this release. Keep the currently deployed v227-compatible Apps Script backend and existing spreadsheet. If your deployed Apps Script is older than the v225 CSAT single-bank storage contract, update it from `backend/apps-script/Google_Apps_Script_Backend.gs` and deploy a new version while preserving Script Properties and all existing data.

## Post-deploy verification
1. Open the site and sign in with an approved student account.
2. On a CSAT planner day, open Daily CSAT practice; confirm a 10-question set and 30-minute timer.
3. On a GS planner day, open Daily CSAT practice; confirm a 4-question follow-up and 10-minute timer.
4. Submit a test attempt and confirm the saved attempted/correct counts match 4 or 10.
5. Check Netlify logs for `gemini-daily-csat-scheduler` and Admin Gemini Logs for the generation event. If the bank is pending, confirm the scheduler retries every five minutes.
6. Confirm the dashboard cards are compact and there is no artificial blank vertical region.

## Important
Local build and regression tests are not a live service check. Production Gemini generation, Apps Script connectivity, and Netlify deployment must be verified after deployment. Do not run `setupDatabase()` or reset the spreadsheet.
