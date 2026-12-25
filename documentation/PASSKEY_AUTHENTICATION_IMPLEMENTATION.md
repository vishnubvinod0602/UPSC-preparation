# Passkey authentication and encrypted-record unlocking

## What this release adds

- Keeps Telegram OIDC as the required identity/session sign-in.
- Adds WebAuthn passkey registration and server-side verification.
- Uses WebAuthn PRF output, where supported, to derive a local AES-GCM wrapping key.
- After the existing passphrase unlocks the current study-record key, a registered passkey can wrap that same 256-bit key for the authenticated student and credential.
- On later visits, Telegram sign-in followed by passkey verification unwraps the existing study-record key locally; the passphrase remains an independent fallback.
- Supports multiple credentials per student. Each credential receives its own encrypted key wrapper.
- Stores only the credential public key, PRF salt, and encrypted key wrapper in Google Sheets. No passphrase, PRF output, or plaintext study-record key is sent to the backend.

## Important compatibility notes

- Existing encrypted records are not re-encrypted or rewritten by this feature.
- The existing KDF_SALT must not be changed.
- The AES-GCM record format and existing PBKDF2 passphrase derivation remain compatible.
- The passphrase remains available through the existing unlock button.
- Passkey unlock requires a browser/platform that supports WebAuthn PRF for the selected passkey. If PRF is unavailable or a credential has no key wrapper, use the passphrase fallback and register that device again.
- Telegram authentication remains required before the passkey unlock step; this is not a Telegram-free sign-in replacement.

## Deployment

1. Replace the files in the Netlify project with this release, preserving the existing Netlify environment variables and Apps Script deployment configuration.
2. In the existing Google Apps Script project, replace the backend source with `Google_Apps_Script_Backend.gs` from this release. Do **not** run `setupDatabase()` and do not edit or delete `EncryptedRecords`, `KDF_SALT`, or existing passkey rows.
3. Deploy the Apps Script Web App as a new version using the same deployment URL and the existing execution/access settings. Confirm the `NETLIFY_API_SECRET` Script Property still matches the Netlify value.
4. In Netlify, set `WEBAUTHN_ORIGIN` to the exact HTTPS origin used by students, for example `https://your-site.netlify.app`, and `WEBAUTHN_RP_ID` to its hostname only, for example `your-site.netlify.app`. They must match exactly. Use the custom domain consistently if students use one.
5. Deploy the Netlify site. The existing `@simplewebauthn/server` dependency is already declared in `package.json`.
6. Sign in with Telegram, unlock once with the existing passphrase, then register a passkey. Complete the platform prompt and the follow-up passkey prompt so the PRF-derived wrapper can be saved.
7. Sign out or reload, sign in with Telegram again, and test **Unlock with passkey**. Also test **Unlock with passphrase** to confirm the fallback still works.
8. Repeat steps 6–7 separately for the second student's Telegram account and each additional device.

## Validation performed for this code package

- Netlify function JavaScript syntax checks.
- Existing project static build validation (`scripts/validate-build.mjs`).
- Existing Apps Script syntax-check utility.
- No live Telegram, Netlify, Google Apps Script, browser authenticator, Android, or Apple tests were run.

## Not included in this release

- QR-based recovery and administrator-approved recovery.
- Passkey revocation/device-removal UI.
- A passkey-only identity login that bypasses Telegram.
- Automatic removal of the passphrase.

Keep the passphrase and a secure backup until both students have independently tested passkey unlock on their own devices and the encrypted records have been verified.

## QR recovery, administrator approval and device revocation (this update)

- Students can create a five-minute, single-use recovery request from the unlocked workspace. The QR contains a cryptographically random 256-bit token; Google Sheets stores only its SHA-256 hash, requester ID, expiry and status.
- The administrator must scan the QR (where the browser supports `BarcodeDetector`) or paste the token, independently verify the student's identity, and approve it. The token is single-use and is consumed by the server when the next/additional passkey registration options are requested.
- After approval, the student registers a replacement/additional passkey and links it to the existing local study-record key. The passphrase remains available as fallback.
- After the first passkey has been registered, adding another passkey requires a fresh administrator-approved QR request. The first passkey registration remains possible without recovery approval.
- Students can list their own registered devices and revoke a selected passkey. Revocation deletes the corresponding public credential and encrypted key wrapper; it does not delete encrypted study records or other devices' credentials.
- Recovery requests are isolated by Telegram account, expire after five minutes, and cannot be approved by non-admin users. The recovery token itself is never stored in plaintext in Sheets.

### Recovery limits and security boundary

Administrator approval authorizes passkey enrollment only. It does **not** recover, decrypt, or transfer the AES study-record key. The student must still unlock the existing study key using the existing passphrase on the new device (or another working passkey) before linking the replacement passkey. If both the passphrase and every working passkey/key backup are lost, the encrypted historical records cannot be recovered by the administrator. Keep a secure offline passphrase backup.

### Deployment additions

1. Deploy the updated `Google_Apps_Script_Backend.gs` as a new Apps Script version. The `PasskeyRecoveryRequests` sheet is created automatically on first recovery use. Do not run `setupDatabase()`.
2. Deploy the updated Netlify project. No new Netlify secrets are required; existing Telegram, Apps Script and WebAuthn variables remain required.
3. The recovery QR renderer loads QRious 4.0.2 from cdnjs. QR scanning uses the browser's native `BarcodeDetector` and camera API where available; otherwise paste the token scanned by a trusted camera app.
4. Test with one account at a time: create QR, approve as admin, verify status, register/link the new passkey, then revoke a test credential only after confirming another unlock path works.

## MRI clear-form correction

The Clear form action now clears every MRI input (including the hidden GS/CSAT diagnostic section and RCA question-number inputs), clears both paper-specific RCA drafts, exits edit mode, resets the test selector to the first scheduled test and repopulates its date/name/paper defaults, then recalculates the displayed score and wrong-answer count. It does not alter saved MRI history.
