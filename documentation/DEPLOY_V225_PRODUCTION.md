# UPSC Prelims Studio v226 — Production Deployment

## Included change

The full CSAT planner-day bank is now generated in one Gemini request (40 questions total), saved as one shared immutable record, and split server-side into four balanced 10-question sets for students. The non-CSAT-day four-question CSAT follow-up remains unchanged. Duplicate stems are checked within the bank and against all historical CSAT bank records before publishing.

## Deploy

1. Deploy the `v226` project root (the folder containing `netlify.toml`, `package.json`, `public/` and `netlify/functions/`) to the existing Netlify site.
2. Replace the Google Apps Script project with `backend/apps-script/Google_Apps_Script_Backend.gs` and any companion `.gs` files included in `backend/apps-script/`.
3. Deploy a new Google Apps Script Web App version using the same deployment identity and access settings as the current production deployment.
4. Confirm Netlify environment variables remain configured: `APPS_SCRIPT_URL`, the Apps Script secret, `GEMINI_API_KEY` (shared by GS and CSAT), and `GEMINI_CSAT_MODEL`. GS and CSAT share `GEMINI_API_KEY`; CSAT uses `GEMINI_CSAT_MODEL` and GS uses `GEMINI_MODEL`.
5. Keep the existing Gemini GS environment variables and other integrations unchanged.
6. Trigger a Netlify production deploy and verify the deployed build reports the v226 service-worker cache.

## Post-deploy verification

- Check the CSAT scheduler log for one `csat_generation_batch` success with `questionsSaved: 40`.
- Check the CSAT pool contains one record for the new planner date/day and that it contains 40 unique normalized stems.
- Confirm student retrieval returns 10 questions per set, with the 4/2/2/2 category mix, and progresses through all four sets.
- Confirm a historical duplicate causes the candidate bank to be rejected rather than published.
- Confirm the non-CSAT planner-day four-question follow-up still works.

The local build and regression suite passed. Live Netlify, Gemini and Apps Script deployment/verification must be completed in the connected production accounts.
