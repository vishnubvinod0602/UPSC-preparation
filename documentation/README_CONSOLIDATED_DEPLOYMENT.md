# UPSC Prelims Studio — consolidated deployment guide

## Project layout
- `public/`: Netlify-published website and Telegram Mini App.
- `netlify/functions/`: Netlify serverless API and Telegram handlers. Keep this path unchanged.
- `backend/apps-script/Google_Apps_Script_Backend.gs`: the **canonical, complete Apps Script backend**.
- `backend/apps-script/appsscript.json`: Apps Script manifest.
- `backend/apps-script/Apps_Script_Storage_Isolation.gs`: compatibility/placeholder file; it is not the canonical backend.
- `documentation/`: guides and release history.

## Netlify deployment
Deploy the ZIP project root to the existing Netlify site. Do not deploy only `public/`. Keep root `netlify.toml`, `package.json`, `.env.example`, `public/`, and `netlify/functions/` together.

## Google Apps Script deployment
1. Open the existing Apps Script project connected to the existing spreadsheet.
2. Update its canonical source using `backend/apps-script/Google_Apps_Script_Backend.gs`. Do not append duplicate global functions.
3. Merge settings from `backend/apps-script/appsscript.json` into the existing manifest; preserve unrelated scopes and dependencies.
4. Preserve existing Script Properties, spreadsheet ID, `KDF_SALT`, `NETLIFY_API_SECRET`, passkeys, student registrations, calendar IDs and records.
5. Do not run `setupDatabase()` as part of this update.
6. Deploy a new version of the existing Web App, preserving its execute-as/access settings and URL where possible.
7. Keep Netlify `APPS_SCRIPT_URL` and `NETLIFY_API_SECRET` aligned with the existing deployment and Script Property.

## Verification
Run `npm run build` from the project root. Then verify the deployed health endpoint, fresh Telegram login for both approved accounts, read-only calendar status, and finally timers/Mini App. Live service checks must be performed against production.

## Data safety
Do not create a replacement spreadsheet or reset existing data to deploy this release. Back up the existing Apps Script project and spreadsheet before changes. Never paste secrets into chat or source files.


## v138 Gemini daily concept MCQs
Add `GEMINI_API_KEY` to Netlify environment variables before using the daily concept MCQ generator. Optionally configure `GEMINI_MODEL` and `GEMINI_FALLBACK_MODELS` in Netlify private environment-variable settings. Keep the fallback value out of source files and public assets. Only configure models enabled with usable quota in your own AI Studio project. The key stays server-side and must not be added to HTML or Apps Script source. See `README_GEMINI_DAILY_CONCEPT_MCQ.md`.


**Generation reliability (v142):** The MCQ endpoint uses one 22-second overall generation budget, a 4.5-second per-model request timeout, and up to four models total (one primary plus up to three fallbacks). Each model is tried once in sequence so all configured models get an opportunity within the shared time budget. All models share one quota reservation; failed generation releases it.


## Separate Gemini credentials for GS and CSAT

Keep the existing `GEMINI_API_KEY` unchanged for GS question generation and PIB current-affairs grounding. Create a second Google AI Studio API key dedicated to CSAT and add it to Netlify as `GEMINI_CSAT_API_KEY`. CSAT generation uses only this separate key and never falls back to the GS key. Optionally set `GEMINI_CSAT_MODEL`; if omitted, CSAT uses the existing `GEMINI_MODEL` selection while retaining its separate API key. Both keys remain server-side and must never be added to frontend files or Apps Script source.
