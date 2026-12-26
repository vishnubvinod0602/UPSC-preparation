# v250 — 80:20 mixed-source mock engine

## Mock composition
- GS Paper I: 100 questions = 80 active authentic PYQ repository questions + 20 saved Gemini shared-bank questions.
- CSAT Paper II: 80 questions = 64 active authentic PYQ repository questions + 16 saved Gemini CSAT-bank questions.
- No Gemini request is made while starting a mock.
- The mock fails closed if either source does not have its full allocation.

## Source and scoring integrity
- Each attempt stores an immutable question snapshot, including answer key and `sourceType` (`PYQ` or `GEMINI`).
- Server-side scoring uses that snapshot, not a later mutable repository lookup.
- The UI labels each question as Authentic PYQ or Gemini practice.
- Results include source counts and topic breakdowns.
- Existing 8-column `PYQMockAttemptsV1` sheets are extended with a ninth `QuestionsSnapshotJSON` column; existing rows are retained.

## Deploy
1. Deploy the complete `v239` directory to the existing Netlify site.
2. Update the existing Apps Script project from `backend/apps-script/Google_Apps_Script_Backend.gs` and deploy a new Web App version.
3. Keep the existing Apps Script Web App URL, script properties, spreadsheet ID, API secret and OAuth scopes. Do not run `setupDatabase()` and do not delete existing sheets.
4. Drive import remains manual, admin-only and read-only. The importer/repository is not scanned or modified by this update.

## Validation limits
The repository is the already-imported PYQ repository sheet; this release does not inspect the Drive folder. Local build and static regression tests pass. Live Apps Script, Google Sheets and student-account execution must be verified after deployment.
