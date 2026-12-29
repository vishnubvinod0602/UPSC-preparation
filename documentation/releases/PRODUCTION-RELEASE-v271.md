# UPSC Study Website v271 — Current Affairs / CSAT-day routing

## Daily routing
- CSAT planner day: GS daily questions are selected from the administrator-published Current Affairs JSON bank. The GS scheduler does not call Gemini.
- CSAT planner day: CSAT uses the existing Gemini-generated 40-question full bank.
- Non-CSAT planner day: GS continues to use Gemini for the exact planner subject/focus; CSAT continues to use the existing Gemini-generated 4-question mini-bank.
- Student GS retrieval resolves the planner day server-side and reads the administrator Current Affairs bank only on CSAT days. There is no Gemini fallback for that route.

## Admin JSON bank
- The existing Admin → Question Bank & PYQs JSON publisher now additionally publishes normalized questions into a dedicated `CURRENT_AFFAIRS_QBANK` sheet.
- Daily date-specific selections are stored in `CURRENT_AFFAIRS_DAILY`; student claims are stored in `CURRENT_AFFAIRS_CLAIMS`.
- The existing encrypted questionbank record remains for the admin/student catalogue UI.
- Requires at least 40 valid questions to prepare a CSAT-day GS bank.

## Deployment
1. Deploy the complete ZIP to Netlify.
2. Replace the Apps Script backend with `backend/apps-script/Google_Apps_Script_Backend.gs` and deploy a new Web App version, keeping the existing deployment URL, secret, spreadsheet and permissions.
3. Keep `APPS_SCRIPT_URL`, `NETLIFY_API_SECRET`, Gemini keys and other existing environment variables unchanged.
4. Publish the Current Affairs JSON bank again from Admin → Question Bank & PYQs so the dedicated sheet is populated.
5. Verify the CSAT-day and non-CSAT-day scheduler logs before enabling student use.

## Verification limitations
This package has source-level syntax and build checks only. Live Netlify, Apps Script, spreadsheet writes, Telegram cron execution and Gemini provider calls were not performed in this environment. Review the CSAT-day detector against the actual published planner's subject/phase labels before production use.
