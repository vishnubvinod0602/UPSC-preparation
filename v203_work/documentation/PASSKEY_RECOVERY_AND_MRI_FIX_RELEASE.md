# Passkey recovery and MRI clear-form release

## Included
- One-time QR recovery requests with 256-bit random tokens and five-minute expiry.
- SHA-256 token hashes only in Google Sheets; raw tokens are displayed only to the requesting student/admin scan flow.
- Administrator-only approval, account-bound status checks and single-use approval consumption.
- Multi-device listing and student-initiated revocation, including deletion of the matching encrypted key wrapper.
- Additional passkey registrations require a fresh approved recovery token after the first passkey is registered.
- Existing passphrase fallback and historical encrypted records remain intact.
- MRI Clear form now resets all visible/hidden paper-specific fields, RCA drafts, edit state and test defaults.

## Important limits
Administrator approval is not a decryption or key escrow mechanism. Students still need the existing passphrase or a working passkey to unlock the encrypted study-record key. If both are lost, administrators cannot recover historical encrypted records.

## Deploy
1. Deploy `Google_Apps_Script_Backend.gs` as a new Apps Script version using the existing deployment URL and settings. Do not run `setupDatabase()`.
2. Deploy the Netlify project from this ZIP, preserving existing environment variables.
3. No changes to `KDF_SALT`, encrypted records, record formats or existing key wrappers are required.
4. Test the recovery and revocation flow with a non-critical test passkey before revoking any real device.

## Static verification
Run `npm run build` from the project root. The release was checked with Node syntax validation, Apps Script syntax validation, inline browser JavaScript syntax validation, the existing static project validator and calendar sync-lock checks. No live Netlify, Apps Script, Google Sheets, Telegram, Android or Apple authenticator tests were performed.
