# UPSC Study Website — v268 MCQ Bank Context and Fresh-Bank Release

## Scope
- Fixes the day-0 Current Affairs fallback rejection shared by GS and CSAT schedulers.
- Makes the fallback focus explicitly identify Current Affairs.
- Apps Script now validates day-0 fallback using the canonical Current Affairs subject plus a non-empty focus, instead of requiring the focus string itself to repeat the words “Current Affairs”.
- Advances GS and CSAT bank-key namespaces to v5. This creates fresh bank identities without deleting historical rows or student records.
- Preserves the existing one-request bank generation, strict bank validation, historical duplicate checks, and student delivery paths.

## Deploy
1. Deploy this ZIP to Netlify.
2. Replace the Apps Script project source with `backend/apps-script/Google_Apps_Script_Backend.gs` and deploy a new Web App version using the same execution identity, access setting, spreadsheet and script properties.
3. Confirm Netlify `APPS_SCRIPT_WEB_APP_URL` still points to the newly deployed Apps Script Web App URL. Keep existing secrets and Gemini key environment variables unchanged.
4. Trigger/allow the scheduled GS generation. CSAT remains gated by the matching completed GS bank as in the existing design.
5. Verify Admin → Gemini generation & delivery history shows a new v5 bank and 40/40 GS questions; then verify CSAT bank completion according to that day's existing full/mini planner mode.

## Validation
- `node scripts/validate-build.mjs` passed.
- `node scripts/test-mcq-bank-v268.mjs` passed.
- Apps Script source passed Node syntax parsing after copying `.gs` to a temporary `.js` file.
- No live Apps Script, Gemini, Telegram, spreadsheet, or Netlify requests were made. Live deployment is not certified by local checks.
