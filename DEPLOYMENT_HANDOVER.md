# Deployment handover — connection repair

## What this build changes
- Pins Netlify production traffic to the approved Apps Script `/exec` URL supplied for this project.
- Ignores a missing, malformed, or different `APPS_SCRIPT_URL` value rather than silently using a different Apps Script deployment.
- Follows only HTTPS redirects to `script.google.com` and `script.googleusercontent.com`.
- Re-sends the original POST body after Apps Script ContentService redirects, preventing a redirect from silently changing the request method to GET.
- Adds a real local static build validation command (`npm run build`).

## Required Netlify environment variables
Keep existing values. These remain required:
- `NETLIFY_API_SECRET` — must exactly match the Apps Script Script Property; at least 32 characters.
- `SESSION_SECRET` — at least 32 bytes.
- `ALLOWED_TELEGRAM_IDS` — exactly the two approved numeric Telegram IDs, comma-separated.
- `ADMIN_TELEGRAM_ID` — one of those two IDs.
- `TELEGRAM_OIDC_CLIENT_ID`
- `TELEGRAM_OIDC_CLIENT_SECRET`
- `TELEGRAM_REDIRECT_URI` — must match the Telegram OIDC client configuration and this site's callback URL.

`APPS_SCRIPT_URL` may remain set, but it must match the pinned production URL. The pinned URL is authoritative in this release.

## Deploy
1. Back up the currently deployed project.
2. Deploy the complete project root (the folder containing `netlify.toml` and `package.json`) to the existing Netlify site.
3. Keep the existing Netlify site and all existing environment variables.
4. Run `npm install` in the deployment/build environment and `npm run build`.
5. Trigger a fresh production deploy.
6. Check `/.netlify/functions/api?action=health`. This endpoint reports configuration only; it does not make a live Apps Script request.
7. Then test login and the dashboard status check manually.

## Data safety
This package does not run database setup, migrations, resets, or changes to Apps Script, Google Sheets, encryption keys, KDF salt, student records, or calendars. Do not run `setupDatabase()` for this deployment.

## Scope of verification
Static syntax, build validation, route mapping and URL configuration logic can be checked locally. Login, Telegram OIDC, secret equality, Apps Script availability, Calendar permissions and student access require a live test and are not claimed as verified here.
