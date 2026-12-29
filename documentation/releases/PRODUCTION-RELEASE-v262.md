# UPSC Study Website – Production Release v262

## Fix included
- Hardened the GS and CSAT background scheduler's shared question-bank context construction.
- A planner row is accepted only when its date matches the current IST date, its day is an integer from 1 to 108, and both subject and focus are non-empty.
- Invalid, incomplete or malformed planner rows safely use the explicitly supported same-day day-0 Current Affairs context rather than sending an invalid context to Apps Script.
- The GS and CSAT schedulers now send explicitly normalized date, revisionDate, day, subject and focus values to `getGeminiMcqPool`.
- Added a regression test for malformed planner context handling.

## Existing features retained
- High-contrast login page from v260.
- Actual Gemini model logging for GS and CSAT, including fallback models.
- Existing shared question bank, PIB grounding, quota backoff, mock timer auto-submit/retry, session recovery, dashboard and admin features.

## Validation
- `npm run build` passed after the scheduler fix, including the full regression suite and the new v261 context-hardening regression.
- ZIP integrity verified after packaging.
- No live service requests were made by the build.

## Deployment
1. Deploy the Netlify site and Functions from this release.
2. Deploy the matching `backend/apps-script/Google_Apps_Script_Backend.gs` to Apps Script and redeploy the Web App version.
3. Preserve existing environment variables and secrets.
4. Run a live scheduler smoke test and verify the Admin Gemini log and `GEMINI_MCQ_LOGS` sheet.

Local tests cannot verify the deployed Netlify environment, Apps Script deployment URL/version, spreadsheet permissions, Gemini credentials/quota, or Telegram delivery.
