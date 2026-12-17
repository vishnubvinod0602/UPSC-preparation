# UPSC Prelims Studio — Connection Repair Release

## What changed

- Preserved the existing dashboard UI, study trackers, encrypted storage model, two-student access model, Telegram features, passkey flows, reports, timers, and Google Calendar features.
- Added one shared Apps Script URL resolver used by the primary API and scheduled functions.
- The supplied production Apps Script Web App URL is used as a fallback only when Netlify's `APPS_SCRIPT_URL` is missing or invalid. A valid environment value remains preferred.
- Added a non-sensitive API health endpoint at `/.netlify/functions/api?action=health`. It reports whether the environment URL was accepted, whether the built-in fallback was used, and whether a sufficiently long API secret is present. It never returns the secret.
- Improved upstream response parsing and made redirects explicit for Apps Script POST requests.
- Bumped the service-worker shell cache version so installed PWAs replace stale cached shells.

## Required Netlify environment variables

Keep the existing values for `NETLIFY_API_SECRET`, `SESSION_SECRET`, `ALLOWED_TELEGRAM_IDS`, `ADMIN_TELEGRAM_ID`, Telegram OIDC settings, and bot settings. Do not rotate secrets as part of this release.

`APPS_SCRIPT_URL` should be set to the supplied deployed `/exec` URL. The project also has a fallback to that same URL if Netlify is still supplying a stale/invalid URL value.

## Deployment

1. Back up the current Netlify project and Apps Script project.
2. Deploy this entire project folder to the same Netlify site.
3. Preserve all existing Netlify environment variables and values.
4. After deployment, open `/.netlify/functions/api?action=health`. Expected: `ok: true`, `resolvedHost: script.google.com`, `resolvedPathValid: true`, `apiSecretConfigured: true`.
5. If `appsScriptUrlSource` is `built-in-production-fallback`, update the Netlify `APPS_SCRIPT_URL` variable later; the fallback is currently protecting login from a stale/invalid value.
6. Test Telegram login for Student 1 and Student 2, then test dashboard loading, Google Calendar status, timer, records, and Telegram functions.

## Data safety

This release does not run database setup/reset operations, does not edit spreadsheet rows, does not modify `KDF_SALT`, does not alter encryption settings, and does not change Apps Script source or calendar registrations.

## Validation boundary

Static syntax checks are performed locally. A live deployment test requires the user's Netlify environment, Apps Script deployment permissions, and student accounts; those cannot be exercised from this build environment.
