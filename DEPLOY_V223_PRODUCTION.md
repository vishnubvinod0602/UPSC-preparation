# UPSC Prelims Studio v223 — Production Deployment

## Included
- Complete Netlify website and serverless functions.
- Google Apps Script backend source and manifest (`backend/apps-script/`).
- Unique daily MCQ stem validation within generated batches and globally across all previously stored daily MCQ banks before a batch is saved.
- GS readiness includes daily Gemini MCQ accuracy from the first submitted answer; no 30-question threshold is required for that component.
- Updated service-worker cache version (`v223`).

## 1. Netlify deployment
1. Extract this ZIP and deploy the project root to Netlify (do not deploy only `public/`).
2. Set the environment variables listed in `.env.example` in Netlify Site configuration. Use real production values; never commit secrets.
3. Keep the build command empty or `npm run build` only if the build environment installs dependencies first. Publish directory is `public`; functions directory is `netlify/functions` as declared in `netlify.toml`.
4. Trigger a fresh deploy after setting environment variables.

## 2. Google Apps Script deployment
1. Open the Apps Script project connected to the same spreadsheet/database used by the current production site.
2. Replace the backend source with `backend/apps-script/Google_Apps_Script_Backend.gs` and retain `backend/apps-script/appsscript.json` settings.
3. Save and deploy a **new version** of the Web App. Preserve the existing execution/access settings required by the Netlify server-to-server integration.
4. Set/update `APPS_SCRIPT_URL` in Netlify to the deployed `/exec` URL, then redeploy Netlify.
5. Do not create a new spreadsheet or clear the existing MCQ pool/claims/registry sheets; global duplicate detection depends on retained history.

## 3. Verify after deployment
- Check the Netlify function/API health endpoint from the admin diagnostics in the site.
- Confirm Gemini GS and CSAT credentials/models are reported configured.
- Confirm the scheduled `gemini-daily-mcq-scheduler` runs and that a completed bank contains 40 questions.
- Generate a test batch in a non-production test planner slot and verify duplicate stems are rejected before persistence.
- Submit at least one daily MCQ answer and confirm the GS readiness breakdown includes the 5-point Daily Gemini MCQ accuracy component.

## Validation performed for this package
`npm run build` passed, including JavaScript and Apps Script syntax checks and the full repository regression suite. No live Netlify, Gemini, Telegram, or Apps Script requests were made from this build environment. Production deployment and live credentials still need to be configured in the user's accounts.


## v224 update — single-request 40-question daily bank

For the v224 release, deploy the full project and replace the Apps Script backend with the supplied `backend/apps-script/Google_Apps_Script_Backend.gs`. Gemini now generates one complete 40-question bank per successful generation request; student delivery remains four sets of 10. Preserve all existing Netlify environment variables. Verify the admin generation log reports `generation_full_bank` and that bank activation confirms all 40 questions and the existing five-category mix. See `RELEASE_NOTES_v224_SINGLE_REQUEST_40_DAILY_MCQ.md`.
