# Release v46 — Session restoration and visibility corrections

## Resolved
- Preserve the unlocked study key in browser IndexedDB, scoped to the authenticated account and the exact server-issued session ID.
- Restore the encrypted workspace after a reload only after the server confirms that the same session is still valid.
- Expire the workspace at the server-issued session expiry, clear the cached key, and return to passkey sign-in.
- Clear cached study keys on sign-out, failed session restoration, and invalid/expired server sessions.
- Keep the explicit passkey unlock action for a first Telegram-authenticated session or when browser storage is unavailable; no passkey dialog is opened automatically.
- Improve contrast for admin overview labels, plan-count labels, MRI empty states, and chart axis labels.
- Align the loader's four-stage layout and track timing with Prelims → Mains → Interview → LBSNAA.

## Deployment
- Replace the Netlify project source with this release and redeploy.
- No Google Apps Script deployment is required for these changes.
- Preserve all existing Netlify environment variables and the existing Apps Script deployment URL.

## Validation
- `npm run build` passed.
- Static JavaScript/Apps Script syntax, environment-template and frontend API mapping checks passed.
- Calendar sync lock static protocol checks passed.
- No live browser, passkey, Telegram, Netlify or Google Apps Script tests were performed.
