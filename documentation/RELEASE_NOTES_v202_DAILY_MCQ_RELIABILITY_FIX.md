# v202 — Daily MCQ reliability and recovery

## Fixes
- Student batch claims are now validated for payload integrity and the exact five-category distribution before a claim row is committed.
- Daily MCQ claim requests carry a stable UUID through the Netlify API to Apps Script. If the server commits a claim but the response is lost, retrying returns the same ten questions instead of consuming another batch.
- The claims sheet receives a backward-compatible `RequestId` column; existing four-column claim history is retained.
- Student answers, question batch, attempt ID, per-question Error Lab idempotency keys, and pending save state are persisted in session storage so a page refresh does not discard an in-progress or submitted attempt.
- Attempt-history, checklist mirror, and per-question Error Lab saves use stable idempotency keys to prevent duplicate records after retries.
- Attempt-save failures retain the student's answers and expose a Retry save control. A successful save is not reported until the server acknowledges it.
- Error Lab failures are tracked per question and can be retried without recreating successful entries.
- Dashboard refresh failures are isolated from confirmed attempt persistence.
- Service-worker cache advanced to v202.

## Preserved
- Shared 40-question bank and exact five-category distribution.
- Unlimited practice cycles with no repeats within each 40-question cycle.
- Spreadsheet-only student retrieval; student retrieval never invokes Gemini.
- Daily 40-question cap and IST midnight reset.
- Daily CSAT timed challenge, current-affairs concept workflow, CSAT attempt persistence, Error Lab, MRI, Prelims Readiness, calendar and existing dashboard features.

## Deployment
1. Deploy the complete v202 ZIP to the existing Netlify site.
2. Update `backend/apps-script/Google_Apps_Script_Backend.gs` in the existing Apps Script project and deploy a new web-app version with the same deployment settings. This is required for the new claim request ID handling and claims-sheet schema extension.
3. Retain existing Netlify environment variables and Google Apps Script configuration.

## Verification boundary
`npm run build` and the included static/regression tests passed. No live Netlify, Gemini, Apps Script, Telegram or Google Sheets requests were executed in this environment; verify production behaviour after deployment.
