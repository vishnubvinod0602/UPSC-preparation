# UPSC Study Website v273 — Current Affairs Question Bank Hardening

## Fixed
- Current Affairs JSON publishing now requires 40–1,000 valid questions at both Netlify and Apps Script boundaries.
- New banks are staged under a fresh immutable bank ID; existing active bank rows are not cleared during upload.
- The active-bank pointer changes only after the new rows are written, flushed and read back successfully.
- Failed validation/write verification leaves the previous active bank selected.
- Daily materialisation reuses a date's bank only when its bank ID matches the current active bank; otherwise it rebuilds the date snapshot.
- Student claims require a stable request ID, are idempotent on retry, are limited to four sets per student/date, and never fall back to repeated questions.
- Each claim must contain exactly ten unique indexes; completed/remaining counts are calculated from the set number.
- Existing five-column claims sheets remain readable; new claims add a SetNumber column.

## Routing retained
- CSAT planner day: GS from administrator Current Affairs JSON only; CSAT from Gemini full bank.
- Non-CSAT planner day: GS from Gemini planner-specific bank; CSAT from Gemini four-question mini-bank.

## Verification
- Full `npm run build` and regression suite, including v273 Current Affairs hardening test.
- No live Apps Script execution, spreadsheet write, Netlify deployment, scheduled run or Gemini provider request performed.

## Deployment
1. Deploy complete ZIP to Netlify.
2. Replace Apps Script source with `backend/apps-script/Google_Apps_Script_Backend.gs` from this ZIP and deploy a new Web App version using the existing deployment.
3. Keep existing `APPS_SCRIPT_URL`, secrets and spreadsheet ID unchanged.
4. Existing active bank remains in place. Publish a new bank only if desired; new uploads must contain at least 40 questions.
5. Verify repeat request IDs, four claims per student/date, and failed upload preservation in a test account.
