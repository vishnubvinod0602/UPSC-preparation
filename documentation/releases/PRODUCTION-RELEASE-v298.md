# UPSC Study Website v298 — Telegram checklist save reliability

## Fix
- Telegram Mini App checklist items now save the intended checked/unchecked state instead of using a non-idempotent toggle operation.
- Repeated requests and retries no longer reverse a successful completion if the first request timed out after saving.
- Apps Script validates the task ID against the published daily plan, writes under a script lock, flushes the spreadsheet, and returns the authoritative completed task IDs.
- Mini App displays a clear save failure and reloads the authoritative saved checklist on failure.
- Preserves existing student checklist history and existing completion records.
- Service worker cache version bumped to v298.

## Deployment
Deploy the full ZIP to Netlify and deploy `backend/apps-script/Google_Apps_Script_Backend.gs` as a new Apps Script version. Both are required for the new `setTelegramChecklist` action.

## Verification
`npm run build` passed, including the full regression suite and the new v298 idempotent checklist-save test. No live Telegram, Netlify, Apps Script, or Google Sheets operations were performed.
