# v233 — PYQ mock and Drive importer hardening

## Corrections
- Added the Google Drive **read-only** OAuth scope required by `DriveApp` enumeration and file reads.
- Drive import remains explicit, administrator-only, and restricted to the configured folder ID.
- Import now validates each JSON file fully before adding its questions, batches sheet writes, and uses a script lock to prevent concurrent imports/submissions from interleaving.
- Mock creation and submission use a script lock.
- Mock attempts carry a server-verifiable start time. The server enforces a 120-minute deadline (with a 30-second transport allowance); changing the browser clock cannot extend the exam.
- Submission rejects unknown question IDs and invalid answer options, verifies source question paper ownership, and remains idempotent.
- The mock UI now displays a countdown, disables the submit control at expiry, displays topic-level results, and can load submitted mock history.

## Data safety
- No existing student records, encrypted records, or Drive source files are modified.
- The importer only reads source files. Unsupported formats are skipped; JSON files with invalid questions are rejected as a whole.
- No AI is used for PYQ import, mock assembly, scoring, topic analytics, or history. Existing daily GS/CSAT Gemini generation is unchanged and continues using the shared `GEMINI_API_KEY`.

## Deployment
1. Back up the current Netlify project and Apps Script project.
2. Deploy this project root to Netlify.
3. Update the existing Apps Script project with `backend/apps-script/Google_Apps_Script_Backend.gs` and `backend/apps-script/appsscript.json`.
4. Deploy a new Apps Script Web App version using the existing deployment URL and execution identity. Google will request the additional Drive read-only authorisation; approve it for the deployment account.
5. Keep the execution account's Drive folder permission at Viewer. Do not grant Editor access.
6. Keep existing Netlify environment variables and Apps Script `NETLIFY_API_SECRET` unchanged.
7. Run `npm ci` and `npm run build`. Test with a staging spreadsheet before opening the feature to students.

## Verification limits
`npm run build` performs local/static regression tests only. It does not contact the live Drive folder, Apps Script deployment, spreadsheet, Netlify, Telegram, or Gemini. The Drive folder is not inspected by the build or by this release process.
