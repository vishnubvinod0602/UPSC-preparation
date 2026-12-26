# v117 — API error scope and camera privacy fix

## Corrections
- Kept `requestedAction` available to the API handler catch block and initialized it from Netlify's parsed query parameters before parsing `rawUrl`. This prevents the error reporter from throwing a second `ReferenceError` when the request URL is malformed or unavailable.
- Packaged the site with `netlify.toml`, `netlify/functions/`, and frontend files at the ZIP root. Do not deploy an enclosing project folder as the publish root.
- Hardened passkey-recovery QR camera lifecycle: stop tracks on scan success, scan errors, page hide/unload, and navigation away from the admin tab; cancel pending animation frames; release a stream if permission resolves after the user has navigated away; handle unsupported camera APIs.

## Validation
- `node scripts/validate-build.mjs` passed.
- `node scripts/verify-calendar-sync-lock.mjs` passed.
- `node scripts/verify-calendar-event-manifest.mjs` passed.
- `node --check netlify/functions/api.mjs` passed.
- `node --check` on the Apps Script source copy passed.
- ZIP integrity passed.
- No live Netlify, Telegram, Apps Script, camera-device, or Google Calendar tests were performed.

## Deployment
Deploy the ZIP contents from the archive root to Netlify. Keep existing Netlify environment variables, Apps Script deployment URL, database, student records, calendar registry, Script Properties, and bot tokens. This release changes the Netlify function and frontend only; no Apps Script redeployment or data reset is required.
