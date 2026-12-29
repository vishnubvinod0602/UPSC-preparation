# v270 — Admin JSON Question Bank Publisher

## Included
- Adds an administrator-only JSON question-bank uploader in Admin → Question bank & PYQs.
- Validates JSON before publish: question stem, exactly four distinct options, A–D answer, explanation, duplicate stems, and a maximum of 1,000 questions per upload.
- Supports the website question-bank JSON shape (`{ "title": "...", "questions": [...] }`) and a bare questions array.
- Publishes the encrypted bank as a shared `questionbank` record so both approved students can see it in the Question Bank tab.
- Adds admin management to view published banks and delete a bank without touching student progress or other banks.
- Backend enforces admin-only create/update/delete and allows authenticated students to read shared question-bank records.
- Uses the existing encrypted-record chunk storage for larger JSON payloads; no new environment variables, API keys, spreadsheet tabs, or Drive access are required.

## Deployment
1. Deploy this ZIP to Netlify.
2. Deploy the updated `backend/apps-script/Google_Apps_Script_Backend.gs` as a new Apps Script Web App version, keeping the existing deployment URL, spreadsheet, script properties and permissions.
3. Keep all existing Netlify environment variables unchanged.
4. Sign in as administrator → Admin dashboard → Question bank & PYQs → Add a question bank from JSON → Validate & preview → Publish.
5. Both approved student accounts can open the published bank under Question Bank → Additional practice question banks.

## Verification boundary
Build and automated regression tests validate syntax, existing project checks, JSON validation rules and server-side access-control rules. No live Netlify deployment, Apps Script deployment, spreadsheet write, or two-account browser session is performed by this package build.
