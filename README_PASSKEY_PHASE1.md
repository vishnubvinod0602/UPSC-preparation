# UPSC CSE Study Group — Passkey Phase 1

This is a **pre-deployment implementation package**, not a live deployment.

## What this phase adds

- Passkey registration after the existing Telegram sign-in.
- Server-side WebAuthn registration and assertion verification using `@simplewebauthn/server`.
- Exact relying-party configuration for `https://upscvishnuprep.netlify.app`.
- Credential public keys, counters, transports, PRF salts and short-lived challenges stored server-side.
- A passkey setup control in the existing unlock screen.

## What this phase does NOT do yet

- It does not remove the shared passphrase.
- It does not change `KDF_SALT`.
- It does not migrate, rewrite, or delete any encrypted study records.
- It does not yet wrap or unlock the AES data-encryption key with PRF output.
- It does not yet activate passkey-only login or recovery.

The passphrase remains required for existing records until a later migration phase is completed and verified.

## Files changed

- `netlify/functions/api.mjs`
- `public/index.html`
- `package.json`
- `Apps_Script_Passkey_Phase1_PATCH.txt` (additive patch for the existing Apps Script)

## Apps Script patch

Do not replace your existing `Code.gs` with a different backend. Open the existing `Code.gs`, add the functions from `Apps_Script_Passkey_Phase1_PATCH.txt`, then add the five action-router cases exactly where the patch describes.

The new `PasskeyCredentials` sheet is created automatically the first time the passkey list is requested. Do not run `setupDatabase()` for this change. Existing sheets and `KDF_SALT` are not changed.

After saving the Apps Script code, create a **new version of the existing Web App deployment** and retain the same deployment URL and access configuration.

## Netlify dependency

The project now depends on `@simplewebauthn/server` (13.x). Because this package was added without network access to regenerate the npm lockfile, this ZIP intentionally omits `package-lock.json`. Run `npm install` in the project directory before deploying; this will generate a matching lockfile. Do not run `npm ci` before generating that lockfile.

Keep all existing Netlify environment variables unchanged. No new environment variables are required for this phase.

## WebAuthn relying party

- RP ID: `upscvishnuprep.netlify.app`
- Expected origin: `https://upscvishnuprep.netlify.app`
- RP name: `UPSC CSE Study Group`

Use the exact HTTPS domain above when testing. A different Netlify preview domain will not match the configured origin.

## Validation still required before production use

- Install dependencies and build on the Netlify runtime.
- Test passkey registration on a supported Android browser and an Apple device/browser.
- Confirm `clientExtensionResults.prf.enabled === true` on the device before accepting registration.
- Confirm the server rejects invalid origins, expired challenges, wrong Telegram identities, altered assertions and duplicate credentials.
- Test that a user can register more than one device.
- Only after these tests should the later PRF key-wrapping and historical-record migration be implemented.

No credentials, secrets, passphrases, or private keys are included in this package.


## Phase 1A authentication test

The unlock screen includes a **Test passkey authentication** button. After Telegram sign-in, use it to perform a WebAuthn assertion and server-side signature verification. This is a test only: it does not unlock records, derive an encryption key, or replace the existing passphrase.
