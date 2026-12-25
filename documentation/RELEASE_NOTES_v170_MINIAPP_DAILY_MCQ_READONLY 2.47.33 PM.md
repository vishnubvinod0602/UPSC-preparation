# v170 — Telegram Mini App Daily MCQ checklist item

## Changes
- Added **Daily MCQ · Set 1** to the Telegram Mini App daily checklist.
- The item is read-only in the Mini App. Tapping its checkbox or row displays a clear instruction to complete and submit the quiz in the main UPSC Study Website.
- The website now mirrors its successful daily MCQ submission to a dedicated `TelegramDailyMcqStatus` Apps Script sheet.
- The Mini App reads that server-side status and displays Pending/Completed; it never calls the checklist toggle endpoint for this item.
- Study-partner progress includes the read-only MCQ completion status.
- Existing editable Mini App checklist tasks and their task IDs remain unchanged.

## Deployment
Deploy the complete ZIP to Netlify and update the Google Apps Script deployment with the included `backend/apps-script/Google_Apps_Script_Backend.gs`. The `TelegramDailyMcqStatus` sheet is created automatically on first status read/write.

## Verification
`npm run build` passed, including static project validation, inline HTML JavaScript syntax, existing regression suites, and Gemini MCQ checks. No live Netlify, Telegram, Apps Script, or Google Sheets request was performed in this environment.
