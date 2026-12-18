# Deployment handover — Google Apps Script + Netlify connection rebuild

## What changed
- Replaced the Apps Script source with the latest two-student backend supplied for this project, including calendar action aliases and read-only calendar diagnostics.
- Rebuilt the Netlify-to-Apps-Script transport to follow Apps Script ContentService redirects using browser-compatible semantics: POST becomes GET for 301/302/303; 307/308 preserve POST.
- Restricts redirect destinations to HTTPS `script.google.com` and `script.googleusercontent.com`.
- Adds a real upstream GET health probe. `/.netlify/functions/api?action=health` now checks the Apps Script web app response instead of reporting configuration alone.
- Routes admin calendar diagnostics to the Apps Script read-only diagnostics action.
- Adds request IDs and safe error logging to the Netlify API handler. Request bodies, secrets, and student emails are not logged.
- Adds static build validation. No live network or account tests are claimed.

## Apps Script deployment
1. Back up the current Apps Script project source.
2. Open the Apps Script project connected to the existing spreadsheet.
3. Replace the existing backend source with `Google_Apps_Script_Backend.gs` from this package. Do not append it below the old source; replace the old source to avoid duplicate function definitions.
4. Keep the existing Script Properties. In particular, keep `NETLIFY_API_SECRET` exactly as it is. Do not create a new secret unless you deliberately update Netlify to match.
5. Keep the existing spreadsheet ID and all existing sheets. This source retains the same spreadsheet ID and does not require a database reset.
6. Do not run `setupDatabase()`. Do not edit/delete `EncryptedRecords`, `AppMeta`, `KDF_SALT`, passkey data, student registrations, or calendar IDs.
7. If Apps Script asks for authorization, run `authorizeCalendarApp()` and approve the requested Calendar/Sheets permissions.
8. Open **Deploy → Manage deployments**, edit the existing Web App deployment, select **New version**, and deploy. Keep the existing deployment ID/URL so the pinned Netlify URL remains valid. Confirm access is configured as required by the existing architecture (execute as deployment owner; access for the Netlify server request).

## Netlify deployment
1. Back up the existing Netlify project and deploy the complete `UPSC-Prelims-Dashboard` folder from this ZIP to the existing site.
2. Preserve all existing environment variables and values: `NETLIFY_API_SECRET`, `SESSION_SECRET`, `ALLOWED_TELEGRAM_IDS`, `ADMIN_TELEGRAM_ID`, Telegram OIDC client ID/secret, `TELEGRAM_REDIRECT_URI`, and `APPS_SCRIPT_URL`.
3. `NETLIFY_API_SECRET` in Netlify must exactly match the existing Apps Script Script Property. Never paste it into chat or commit it to source control.
4. `APPS_SCRIPT_URL` should remain the existing `/exec` deployment URL pinned in `netlify/functions/_apps-script-config.mjs`. Do not create a new Apps Script deployment unless you also intentionally update this pinned URL.
5. Build with `npm install` and `npm run build`, then deploy to production.

## Verification sequence after deployment
1. Open `https://<your-site>/.netlify/functions/api?action=health`. A successful response must include `ok: true`, `appsScriptReachable: true`, and `appsScriptService: "UPSC CSE Study Group"`. This is a real unauthenticated GET probe of the deployed Apps Script `doGet()` endpoint.
2. Sign in through the existing Telegram login.
3. In the Google Calendar section, refresh the status.
4. As administrator, run the existing calendar diagnostics action. It now invokes the Apps Script read-only diagnostics function and returns the saved-registration and calendar-access checks without returning emails, calendar IDs, or secrets.
5. If the public health probe fails, investigate the Apps Script deployment URL/access settings and redirect response. If health passes but authenticated diagnostics fails, inspect the Netlify function request ID/error and confirm secret equality and the Apps Script deployment version.

## Data and security safety
- This package does not run `setupDatabase()`, reset student records, rotate secrets, alter the encryption salt, or migrate passphrases/passkeys.
- The existing passphrase/encryption model remains unchanged.
- The read-only diagnostics function does not modify calendar registrations, sharing permissions, events, or stored records.
- Calendar status itself may reapply viewer permissions for registered addresses as part of the existing backend behavior; it does not verify invitation acceptance or recipient-side visibility.

## Verification scope
Static syntax, package build validation, and source-level route checks were run locally. No live Apps Script deployment, Netlify deployment, Telegram login, secret equality, spreadsheet access, or recipient-side calendar visibility was tested from this environment.
