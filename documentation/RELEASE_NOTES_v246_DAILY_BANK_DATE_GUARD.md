# v246 — Daily question-bank date guard and no-plan Current Affairs fallback

## Fixes
- GS scheduler reads only the study-plan entry for the current Asia/Kolkata date. It no longer selects the next future planner row.
- When today's planner entry is absent, GS uses a same-day `Current Affairs` context and PIB-grounded sources. The bank identity and revision date are today's IST date.
- CSAT uses the same same-day plan/fallback context and remains blocked until the matching GS bank is saved and verified at 40/40.
- Apps Script accepts planner day `0` only as the daily Current Affairs fallback for GS and CSAT bank keys; normal planner days remain 1–108.
- Bank fullness is based on rows whose `CreatedAt` date in Asia/Kolkata matches the requested revision date. Stale rows under a reused key are replaced instead of causing a false `bank full` response.
- Historical question stems remain in the global uniqueness check; prior daily banks and student claims are not purged.
- Service-worker cache rotated to v246.

## Validation
- `npm run build` passed all static checks and regression tests.
- No live Netlify, Gemini, Google Sheets, Apps Script Web App, or Telegram calls were made during validation.

## Deployment
Deploy the complete site package to the existing Netlify site. Update the existing Apps Script project with `backend/apps-script/Google_Apps_Script_Backend.gs` and deploy a new Web App version. Keep existing script properties, spreadsheet ID, API secret, and Netlify environment variables unchanged.
