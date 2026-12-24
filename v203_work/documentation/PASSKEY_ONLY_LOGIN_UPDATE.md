# Passkey-only sign-in update

The login page now supports two routes:

1. **Passkey sign-in**: choose Student 1 or Student 2, authenticate with that account's registered PRF-enabled passkey, and unlock the encrypted study records in the same sign-in flow. Telegram login is not required for this route.
2. **Telegram sign-in**: Telegram identifies the account; a registered passkey is still required to unlock encrypted study records.

The student selector is only an account hint. The server resolves the selected slot to one of the two IDs in `ALLOWED_TELEGRAM_IDS`, verifies the WebAuthn assertion against that account's stored credential, and only then issues the normal signed `study_session` cookie. Administrator status is derived server-side from `ADMIN_TELEGRAM_ID`.

Passkey sign-in uses the existing credential records, PRF salts, encrypted study-key wrappers, KDF salt, and encrypted study records. It does not re-encrypt records or create a new study key. Existing registered passkeys must be PRF-enabled and have a saved study-key wrapper.

## Deployment

Deploy the updated Netlify project. No Google Apps Script deployment or spreadsheet reset is required. Keep the existing Netlify values for `ALLOWED_TELEGRAM_IDS`, `ADMIN_TELEGRAM_ID`, `SESSION_SECRET`, `APPS_SCRIPT_URL`, `NETLIFY_API_SECRET`, `WEBAUTHN_RP_ID`, and `WEBAUTHN_ORIGIN` unchanged. `WEBAUTHN_RP_ID` and `WEBAUTHN_ORIGIN` must continue to match the deployed HTTPS domain.

## Validation boundary

Static syntax and project build checks were run. No live WebAuthn ceremony, browser/device compatibility test, Telegram login, Netlify deployment, or Apps Script network request was performed. Test passkey sign-in for both account slots after deployment before relying on it.
