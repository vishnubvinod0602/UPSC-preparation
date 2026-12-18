# Passkey + Telegram dual-login security corrections

## Login behavior
- Passkey-only sign-in uses WebAuthn discoverable credentials. The browser no longer asks the user to choose Student 1 or Student 2.
- The credential ID is resolved against the two approved student accounts on the server. The returned WebAuthn user handle is checked against the server-derived account identifier before a session is issued.
- The same assertion's PRF output is used locally to unwrap that account's existing encrypted study key. Telegram login remains available and still requires a passkey to unlock records.

## Abuse and concurrency protections
- Login requests are rate-limited by a SHA-256 digest of Netlify's trusted `x-nf-client-connection-ip` header. The Apps Script rate counter is persistent and guarded by a script lock (24 requests per 15 minutes per source IP).
- Every passkey challenge has a cryptographically random challenge ID. Challenge values are stored separately, consumed once under a lock, and expire after five minutes. Parallel authentication or registration attempts no longer overwrite a single per-user challenge slot.
- Passkey login options are discoverable and do not accept a student slot from the browser.

## Deployment
1. Keep the existing Netlify environment variables, Apps Script URL, spreadsheet and encryption salt unchanged.
2. Deploy the updated `Google_Apps_Script_Backend.gs` as a new version of the existing Apps Script web app deployment. Keep the same deployment URL and execute-as/access settings.
3. Deploy the updated project to Netlify.
4. Confirm each student's registered passkey is a discoverable/resident credential, supports WebAuthn PRF, and has a saved study-key wrapper. Existing non-discoverable credentials cannot perform account-independent passkey login; sign in through Telegram and register a new passkey with resident key required, then link its wrapper.
5. Test Student 1 and Student 2 separately on their own devices. Do not delete existing credentials or key wrappers until each new passkey has successfully unlocked that student's records.

No existing encrypted records, key wrappers, or student data are migrated or deleted by these changes.

## Follow-up implementation corrections (2026-12-18)

- The discoverable passkey login flow converts every `allowCredentials[].id` Base64URL value into binary data before calling `navigator.credentials.get()`, as required by WebAuthn.
- The existing per-credential PRF `evalByCredential` mapping and credential-specific salts are retained.
- The Apps Script login rate limiter now performs an hourly, lock-protected cleanup of expired rate-limit records (older than 24 hours) and expired WebAuthn challenge records. This prevents Script Properties from accumulating stale entries during repeated or concurrent login attempts.
- Challenge consumption remains single-use and protected by the Apps Script script lock.

Validation performed: Netlify function syntax, Apps Script syntax, project validation, and calendar sync-lock static checks. No live browser, WebAuthn authenticator, Netlify, or Apps Script service tests were performed.
