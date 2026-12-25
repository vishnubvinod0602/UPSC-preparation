# Netlify environment variables and secret handling

This release removes the Apps Script deployment URL from source code. Netlify must receive it only as the `APPS_SCRIPT_URL` environment variable. Do not put live URLs, tokens, client secrets, IDs, or generated keys in source files, HTML, ZIPs, or public repositories.

## Required Netlify environment variables

Set all 14 names below in **Netlify → Site configuration → Environment variables**. `.env.example` contains placeholders only and is not a source of live credentials.

| Variable | Required value |
|---|---|
| `ADMIN_TELEGRAM_ID` | Numeric Telegram user ID of the administrator; must be one of the two allowed IDs. |
| `ALLOWED_TELEGRAM_IDS` | Exactly two distinct numeric Telegram user IDs, comma-separated. |
| `APPS_SCRIPT_URL` | The current deployed Google Apps Script Web App URL ending in `/exec`. Keep it only in Netlify environment settings. |
| `NETLIFY_API_SECRET` | Random secret of at least 32 characters. Must exactly match the Apps Script Script Property of the same name. |
| `SESSION_SECRET` | A different random secret of at least 32 characters. Replacing it invalidates existing website sessions. |
| `TELEGRAM_GROUP_CHAT_ID` | Telegram group chat ID used by notifications and timer controls. |
| `TELEGRAM_LOGIN_BOT_TOKEN` | Token for the Login Bot; sends website errors, login failures and Google Calendar sync alerts to the group. |
| `TELEGRAM_NOTIFY_BOT_TOKEN` | Token for the notification/scheduling bot. |
| `TELEGRAM_OIDC_CLIENT_ID` | Telegram OIDC application client ID. |
| `TELEGRAM_OIDC_CLIENT_SECRET` | Matching Telegram OIDC client secret. |
| `TELEGRAM_REDIRECT_URI` | Exact HTTPS callback URL registered in Telegram, ending `/.netlify/functions/auth-callback`. |
| `TELEGRAM_TIMER_BOT_TOKEN` | Token for the timer-control bot and interactive daily checklist buttons. |
| `TELEGRAM_WEBHOOK_SECRET` | 32–256 characters; used as Telegram's webhook secret token. |
| `WEBAUTHN_ORIGIN` | Exact HTTPS origin of the production website, with no path or trailing slash. |
| `WEBAUTHN_RP_ID` | Hostname only, with no scheme or path; must equal the host in `WEBAUTHN_ORIGIN`. |

## Important deployment rules

1. Configure values in the Netlify UI for the **Production** deploy context and any other context you intentionally use. Do not commit a `.env` file.
2. The Apps Script URL is no longer pinned in JavaScript. Changing the deployment URL requires updating `APPS_SCRIPT_URL` in Netlify and redeploying functions.
3. Set `NETLIFY_API_SECRET` in Apps Script **Project Settings → Script Properties** as well as in Netlify. The values must match exactly. Never print either value in logs.
4. `TELEGRAM_REDIRECT_URI` must exactly match the callback URL registered with Telegram and the URI sent in the authorization request.
5. `WEBAUTHN_ORIGIN` host must exactly equal `WEBAUTHN_RP_ID`.
6. Do not change the existing spreadsheet ID, `KDF_SALT`, encrypted records, Telegram allow-list, or admin ID as part of this connection rebuild.
7. Do not run `setupDatabase()` as part of deployment.

## Health check

After deploy, open `/.netlify/functions/api?action=health` on the production site. The health function performs an authenticated POST to Apps Script using `NETLIFY_API_SECRET`; it verifies that the URL resolves, the Apps Script deployment is running, and both copies of the API secret match. The response lists missing environment-variable **names only**, never values.

A successful response must include `ok: true`, `appsScriptReachable: true`, and `appsScriptAuthenticated: true`. This is a live check only when opened against the deployed production site.

## Telegram login troubleshooting

The callback uses state-specific, short-lived PKCE cookies so concurrent login tabs do not overwrite each other's verifier or nonce. If Telegram still returns `invalid_grant`, verify the exact redirect URI and confirm that the authorization and callback are on the same site/domain. Start a fresh login after each failed attempt; authorization codes are single-use and short-lived. Never manually replay a callback URL or share its `code` parameter.

## Telegram Mini App (v39)

The timer bot also serves the Telegram Study Mini App. Keep `TELEGRAM_TIMER_BOT_TOKEN` and `SESSION_SECRET` configured. The Mini App verifies Telegram's signed `initData` on the server and issues the existing signed session cookie; no additional secret is required. Display names are edited by each student from Settings inside the Telegram Mini App and saved per Telegram account in the Apps Script metadata sheet; no name environment variables are required.

Scheduled group reminders remain separate messages sent with `TELEGRAM_NOTIFY_BOT_TOKEN`. The daily reminder includes a deep link to the Mini App. Configure the timer bot's Main Mini App URL in BotFather as `https://YOUR-SITE/telegram-mini-app.html`, then run the existing **Post timer buttons to Telegram group** setup action to register the webhook, set the private menu button and update the group launch panel.


## Gemini daily MCQ generator (v138)

Add `GEMINI_API_KEY` in Netlify environment variables. Optional `GEMINI_MODEL` defaults to `gemini-4-hydrogen`. The key is used only by the Netlify server function and must never be placed in frontend files or Apps Script source. See `README_GEMINI_DAILY_CONCEPT_MCQ.md`.


## Separate Gemini credentials for GS and CSAT

Keep the existing `GEMINI_API_KEY` unchanged for GS question generation and PIB current-affairs grounding. Create a second Google AI Studio API key dedicated to CSAT and add it to Netlify as `GEMINI_CSAT_API_KEY`. CSAT generation uses only this separate key and never falls back to the GS key. Optionally set `GEMINI_CSAT_MODEL`; if omitted, CSAT uses the existing `GEMINI_MODEL` selection while retaining its separate API key. Both keys remain server-side and must never be added to frontend files or Apps Script source.
