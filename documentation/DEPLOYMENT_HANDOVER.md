# Deployment handover — secured Netlify and Google Apps Script rebuild

## What changed in this release
- Removed the deployed Apps Script URL from source code. The Netlify function now reads it only from `APPS_SCRIPT_URL`.
- Added `.env.example` with placeholders for the 14 requested Netlify environment variables; it contains no live credentials.
- Added `.gitignore` protection for `.env`, Netlify local state, build output, and dependencies.
- Added authenticated Apps Script health action. The health endpoint sends a POST containing the Netlify secret and verifies the Apps Script response, so it checks secret equality as well as reachability.
- Corrected the Netlify health and diagnostics response fields for environment-supplied URLs.
- Updated Telegram PKCE cookie handling to use state-specific cookie names, preventing parallel login tabs from overwriting one another's state, verifier, and nonce.
- Added strict HTTPS validation for the Telegram redirect URI and explicit WebAuthn origin/RP ID validation.
- Kept the existing frontend, two-student authorization model, encrypted record structure, Apps Script spreadsheet identity, and feature modules.
- Static checks only; no live service or account testing was performed.

## Apps Script deployment
1. Back up the existing Apps Script project and its Script Properties.
2. Open the Apps Script project connected to the existing spreadsheet.
3. Replace the backend source with `backend/apps-script/Google_Apps_Script_Backend.gs` from this package. Do not append it below old code or retain duplicate function definitions.
4. Keep the existing `NETLIFY_API_SECRET` Script Property. It must exactly match Netlify's value. Do not put the secret in source code.
5. Keep the existing spreadsheet ID and all existing sheets. Do not run `setupDatabase()` and do not edit/delete `EncryptedRecords`, `AppMeta`, `KDF_SALT`, passkey data, student registrations, or calendar IDs.
6. If required, run `authorizeCalendarApp()` once and approve the requested Calendar/Sheets permissions.
7. Use **Deploy → Manage deployments → Edit existing deployment → New version → Deploy**. Updating the version of the existing deployment normally retains its Web App URL. If you deliberately create a new deployment, copy its new `/exec` URL into Netlify's `APPS_SCRIPT_URL` variable.

## Netlify environment variables
Configure the 14 variables listed in `ENVIRONMENT_VARIABLES_AND_SECRET_HANDLING.md` in **Netlify → Site configuration → Environment variables**. Preserve the existing correct values for Telegram IDs, bots, OIDC credentials, session secret, and webhook secret. Do not paste secrets into chat or source files.

In particular:
- `APPS_SCRIPT_URL` must contain the current deployed Google Apps Script Web App URL ending in `/exec`.
- `NETLIFY_API_SECRET` must exactly match the Apps Script Script Property.
- `TELEGRAM_REDIRECT_URI` must exactly match the callback URI registered with @BotFather and end in `/.netlify/functions/auth-callback`.
- `WEBAUTHN_ORIGIN` must be the exact HTTPS website origin; `WEBAUTHN_RP_ID` must be its hostname only.
- Keep `ADMIN_TELEGRAM_ID` and the two values in `ALLOWED_TELEGRAM_IDS` unchanged unless deliberately changing student authorization.

## Netlify deployment
1. Back up the current production site source.
2. Deploy the complete `UPSC-Prelims-Dashboard` folder from this ZIP to the existing Netlify site, not a newly created site.
3. Confirm all 14 environment variables are configured for the Production context.
4. Run `npm install` if needed, then `npm run build`. The build performs static checks and does not require production secrets.
5. Deploy the production build. A failed Netlify secret scan must be investigated; do not disable secret scanning to force deployment.

## Verification sequence
1. Open `/.netlify/functions/api?action=health` on the production site.
2. Success requires `ok: true`, `appsScriptReachable: true`, and `appsScriptAuthenticated: true`. `missingEnvironmentVariables` must be an empty array.
3. Test Telegram login with a fresh login attempt. Do not reuse a callback URL or authorization code.
4. Verify both approved Telegram accounts and administrator permissions.
5. Refresh Google Calendar status and then run the read-only calendar diagnostics.
6. Only after those checks pass, test timer bot controls and scheduled notifications.

## Data and security safety
- This package does not run `setupDatabase()`, reset student records, change the spreadsheet ID, rotate secrets, alter `KDF_SALT`, or migrate passphrases/passkeys.
- The existing passphrase/encryption model remains unchanged.
- The health action is read-only and authenticates using the shared API secret. It does not access or change student records or calendars.
- If a secret was actually exposed outside Netlify/Apps Script secure settings, rotate that specific secret deliberately in both required locations. Rotating `SESSION_SECRET` invalidates existing sessions; rotating Telegram client credentials requires matching @BotFather configuration.

## Verification scope
`npm run build` and source-level syntax/environment/action checks passed locally. No live Apps Script deployment, Netlify deployment, Telegram login, environment equality, spreadsheet access, or recipient-side calendar visibility was tested from this environment.


## v138 Gemini daily concept MCQs
Add `GEMINI_API_KEY` to Netlify environment variables before using the daily concept MCQ generator. Optionally set `GEMINI_MODEL` (default `gemini-2.5-flash`) and `GEMINI_FALLBACK_MODELS` (up to three comma-separated fail-safe model IDs). Only list models enabled with usable quota in your own AI Studio project. The key stays server-side and must not be added to HTML or Apps Script source. See `README_GEMINI_DAILY_CONCEPT_MCQ.md`.


**Generation reliability (v142):** The MCQ endpoint uses one 22-second overall generation budget, a 4.5-second per-model request timeout, and up to four models total (one primary plus up to three fallbacks). Each model is tried once in sequence so all configured models get an opportunity within the shared time budget. All models share one quota reservation; failed generation releases it.


## Separate Gemini credentials for GS and CSAT

Keep the existing `GEMINI_API_KEY` unchanged for GS question generation and PIB current-affairs grounding. Create a second Google AI Studio API key dedicated to CSAT and add it to Netlify as `GEMINI_CSAT_API_KEY`. CSAT generation uses only this separate key and never falls back to the GS key. Optionally set `GEMINI_CSAT_MODEL`; if omitted, CSAT uses the existing `GEMINI_MODEL` selection while retaining its separate API key. Both keys remain server-side and must never be added to frontend files or Apps Script source.
