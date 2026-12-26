# Passkey-only access and administrator controls

## Changes in this release

- Removed the passphrase field and passphrase-unlock action from the website. Encrypted study records now unlock through a registered PRF-enabled passkey and its saved encrypted study-key wrapper.
- Moved the QR recovery approval scanner, request verification, approval action, and request list into **Admin → Passkey administration**. They are hidden from Student 2.
- Admin visibility is refreshed from the server-authenticated session on every sign-in and reset on sign-out. The Admin tab is also guarded in the client; API and Apps Script administrator checks remain authoritative.

## Required Netlify role configuration

Set `ADMIN_TELEGRAM_ID` to Student 1's numeric Telegram ID. Set `ALLOWED_TELEGRAM_IDS` to the two approved numeric Telegram IDs, including Student 1. The backend derives `isAdmin` from these values; do not rely on a browser-side setting. Redeploy Netlify after changing either variable.

## Important before deploying

Both student accounts must already have at least one PRF-enabled passkey with a saved study-key wrapper. Sign in to each account and verify **Unlock with passkey** works before deploying this passkey-only interface. A passkey credential without its key wrapper cannot decrypt existing records. If a student has no working wrapped passkey, do not revoke their last working passkey or delete the existing encryption configuration; restore access and create a replacement wrapper first.

This release does not re-encrypt, delete, or migrate existing spreadsheet records. The passkey wrapper continues to protect the existing study-record AES key, so this is a passkey-only user experience—not a completed per-student encryption-key migration. Keep the existing `KDF_SALT` and historical encryption configuration unchanged.

## Static validation

The package should be checked with `node --check netlify/functions/api.mjs`, the project's build validation script, Apps Script syntax validation, and ZIP integrity validation. No live Telegram, WebAuthn, Netlify, or Google Apps Script test is performed as part of a static check.
