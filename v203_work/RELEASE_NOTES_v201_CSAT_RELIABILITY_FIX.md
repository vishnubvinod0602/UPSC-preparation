# v201 — Daily CSAT reliability and source verification

## Fixes
- CSAT attempts now retain the complete answer payload and stable idempotency key until the server confirms persistence.
- Save success is shown only after a valid server acknowledgement (`ok` plus `recordId`).
- Failed saves expose a retry action; the generated set and answers are retained and are not regenerated.
- Apps Script `saveRecord` now supports UUID idempotency keys under the script lock, returning the existing record on safe retries rather than creating duplicates.
- The 30-minute deadline, generated set, answers and pending-save state are persisted in session storage and restored after page refresh. Expired attempts auto-submit on restore.
- Current-affairs generation requests Google Search grounding and requires traceable grounded web sources. Ungrounded generation fails closed; grounded source titles and URLs are displayed and stored with the attempt.
- Expanded planner matching for CSAT concept labels.
- Stronger passage distinctness and duplicate question-stem checks.
- Expanded Gemini model fallback attempts with a bounded per-candidate timeout.
- Service-worker cache advanced to v201.

## Verification
- `npm run build` passed, including inline JavaScript syntax and the full existing regression suite.
- Added regression assertions for source grounding, refresh recovery, save retry and server idempotency.
- No live Gemini, Netlify, Apps Script or Google Sheets requests were made. Production grounding compatibility and end-to-end persistence must be confirmed after deployment.

## Deployment
1. Deploy the complete v201 ZIP to the existing Netlify site.
2. Update the existing Apps Script project with `backend/apps-script/Google_Apps_Script_Backend.gs` and deploy a new web-app version, preserving the existing deployment settings.
3. Keep the existing `GEMINI_API_KEY` and other Netlify environment variables.
