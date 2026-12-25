# UPSC Prelims Studio v227 — Production deployment

## Gemini credential configuration (important)

Configure **one Gemini API key only** in Netlify:

- `GEMINI_API_KEY` — the same Google AI Studio API key is used by both GS and CSAT.
- `GEMINI_MODEL` — required default model for GS and CSAT.
- `GEMINI_CSAT_MODEL` — optional CSAT-only model override. If absent, CSAT automatically uses `GEMINI_MODEL`.

Do not create or configure `GEMINI_CSAT_API_KEY`. Do not put Gemini keys in HTML, browser JavaScript, Google Apps Script source, or this ZIP. Keep secrets in Netlify's environment-variable settings, with Functions scope enabled for production deploy contexts.

## Deploy Netlify

1. Back up the current deployed site and its environment-variable configuration.
2. Extract the ZIP and deploy the **contents of the `v227/` project root**, not only `public/`.
3. Preserve the existing Netlify site and domain; do not create a replacement site.
4. Confirm the existing required environment variables remain configured, especially `APPS_SCRIPT_URL`, `NETLIFY_API_SECRET`, `SESSION_SECRET`, Telegram/OIDC/WebAuthn settings, `GEMINI_API_KEY`, and `GEMINI_MODEL`.
5. Remove any obsolete `GEMINI_CSAT_API_KEY` variable if one was previously created. This release does not read it.
6. `GEMINI_CSAT_MODEL` is optional. Remove it if you want both subjects to use exactly the same model, or retain it only if you intentionally want a different CSAT model. Both always use the same `GEMINI_API_KEY`.
7. Trigger a production deploy and inspect the Netlify function logs for GS and CSAT scheduler outcomes.

## Google Apps Script

1. Back up the existing Apps Script project and spreadsheet.
2. Update the canonical source from `backend/apps-script/Google_Apps_Script_Backend.gs` in the existing Apps Script project.
3. Merge `backend/apps-script/appsscript.json` settings into the existing manifest; preserve unrelated scopes/dependencies.
4. Preserve Script Properties, spreadsheet ID, `KDF_SALT`, `NETLIFY_API_SECRET`, passkeys, student registrations, calendar IDs, and all existing records.
5. Do **not** run `setupDatabase()` and do not create a replacement spreadsheet.
6. Deploy a new version of the existing Web App, preserving execute-as/access settings and the existing URL where possible.
7. Confirm Netlify `APPS_SCRIPT_URL` and `NETLIFY_API_SECRET` match the existing Apps Script deployment and Script Property.

## Production verification checklist

- `npm run build` completes successfully.
- `/.netlify/functions/api?action=health` reports `ok: true` and no missing required environment variables.
- A GS scheduled run uses `GEMINI_API_KEY` and `GEMINI_MODEL`.
- A CSAT scheduled run uses the same `GEMINI_API_KEY`; it selects `GEMINI_CSAT_MODEL` only when explicitly configured, otherwise `GEMINI_MODEL`.
- On a CSAT planner day, one Gemini request produces a validated 40-question bank; students receive four sequential sets of 10 with the preserved 4/2/2/2 category mix.
- The non-CSAT-day four-question CSAT follow-up remains available.
- Historical CSAT question stems are checked before a new bank is persisted; previously published banks remain intact.
- Test with approved student accounts and verify the Admin Gemini Logs without exposing secret values.

## Rollback

If production checks fail, redeploy the previous known-good Netlify deploy and restore the backed-up Apps Script version. Do not delete or reset the spreadsheet or Script Properties during rollback.

**Deployment status:** This package can be built and deployed using the steps above. No live Netlify or Apps Script deployment is performed by generating this ZIP; production health and live Gemini generation must be verified in your accounts after deployment.
