# v169 — Daily MCQ in the website checklist

## Changes
- Added a **Daily MCQ · Set 1** task to the student dashboard's Daily checklist.
- The task opens the existing Daily MCQ workspace from the dashboard.
- The task is marked complete only after the student submits all 10 questions in a batch.
- Completion is saved as an encrypted, account-owned progress record keyed to the current calendar date, with the study-plan date, subject, score and attempt count retained.
- The dashboard checklist restores its Pending/Completed state from saved records after refresh or sign-in.
- Existing checklist, study-plan, MCQ bank, Error Lab and other dashboard functions are retained.

## Validation
- `npm run build` passed, including static implementation checks, inline-script syntax, existing regression suites and Gemini shared-bank tests.
- Validation is static/local. No live Netlify, Apps Script, Google Sheets, Gemini or Telegram service calls were made.
