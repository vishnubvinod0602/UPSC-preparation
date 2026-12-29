# UPSC Study Website — v269 shared MCQ context hardening

## Error addressed
The shared GS bank reader now normalizes the supported context shapes before validation:
- canonical Apps Script `args: [context]`
- direct context object
- `{ context: {...} }` and `{ mcqContext: {...} }` wrappers
- nested `{ args: [context] }` wrapper

For the documented unplanned Current Affairs fallback only, an omitted `day` is normalized to day 0 and an omitted focus receives the canonical PIB-grounded fallback focus. Planner contexts are not inferred or relaxed: dates, revision dates, planner day 1–108, subject and focus remain validated.

The validation error now reports the names of invalid fields without exposing student data or secrets. GS pool identity advances to `difficulty-bank-v6`, so existing bank rows and student records are not deleted or overwritten.

## Deploy
1. Deploy this ZIP to Netlify.
2. Deploy `backend/apps-script/Google_Apps_Script_Backend.gs` as a new Apps Script Web App version.
3. Keep the existing `APPS_SCRIPT_URL`, `NETLIFY_API_SECRET`, spreadsheet, execution identity and Gemini keys unchanged.
4. Verify the new Gemini activity log entry. If it still fails, the new error will identify the invalid field(s).

## Validation
- Complete `npm run build` regression suite passed.
- Apps Script syntax validation passed.
- ZIP integrity passed.
- No live Gemini, Apps Script or spreadsheet calls were made; live integration still requires deployment verification.
