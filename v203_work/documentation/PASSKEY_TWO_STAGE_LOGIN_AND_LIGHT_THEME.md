# Passkey two-stage login and light-theme refresh

## Passkey flow changes

After the browser completes the WebAuthn assertion and PRF evaluation, the Netlify `passkeyLoginVerify` handler now uses two Apps Script round trips:

1. `preparePasskeyLoginVerification`: enforces the existing IP rate limit, reads the registered credential directory, and atomically consumes the one-time authentication challenge. Netlify still checks the approved Telegram ID allow-list, verifies the credential user handle, and performs the WebAuthn cryptographic verification.
2. `finalizePasskeyLogin`: after successful WebAuthn verification, updates the authenticator counter and returns the student's KDF salt plus the existing encrypted passkey key wrapper. Netlify creates the same signed session cookie. The browser derives the wrapping key from the PRF output and decrypts the wrapper locally.

The PRF output, wrapping key, plaintext study key, and decrypted records are never sent to Apps Script. Existing passkey credential IDs, public keys, PRF salts, encrypted wrappers, KDF salt, and encrypted record formats are unchanged. The old individual Apps Script actions remain available for passkey setup, management, and older client paths.

Netlify logs now report only the elapsed milliseconds for each of the two stages; they do not log credential IDs, assertions, PRF values, keys, or student identifiers.

## Theme changes

Added `public/dashdark/upsc-light-theme.css`, loaded after the prior Dashdark stylesheet. The revised palette uses a light slate background, white cards, navy text, restrained blue primary actions, and teal secondary accents. The SVG analytics palette was updated to match. No dashboard modules, pane IDs, or navigation handlers were removed.

## Deployment

1. Deploy the updated `Google_Apps_Script_Backend.gs` as a **new version** of the existing Apps Script Web App deployment. Keep the same deployment URL and existing `NETLIFY_API_SECRET` value.
2. Deploy the updated project ZIP to Netlify. Keep all existing environment variables, especially `APPS_SCRIPT_URL`, `NETLIFY_API_SECRET`, `SESSION_SECRET`, `ALLOWED_TELEGRAM_IDS`, `ADMIN_TELEGRAM_ID`, `WEBAUTHN_RP_ID`, and `WEBAUTHN_ORIGIN`.
3. Do not reset passkeys, regenerate `KDF_SALT`, delete key wrappers, or migrate encrypted records.
4. After deployment, test passkey login with each student account and verify that the correct encrypted records unlock.

## Static validation scope

`npm run build` validates the project syntax, environment template, frontend API mappings, and calendar sync lock protocol. No live Apps Script, Netlify, Google Sheets, Telegram, WebAuthn, or browser login requests are made by that build.
