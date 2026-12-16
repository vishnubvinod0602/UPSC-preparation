# Phase 1B — WebAuthn PRF capability test

This is a test-only step after passkey signature authentication. It requests the WebAuthn PRF extension during authentication using the per-credential salt already stored at registration.

- The PRF output is processed locally in the browser only.
- The raw PRF output is not sent to Netlify or Apps Script and is not stored.
- The assertion sent to Netlify contains only the WebAuthn signature-verification fields.
- The test does not create, wrap, replace, or migrate the AES encryption key.
- The shared passphrase and existing encrypted records remain unchanged.

Deploy the project with the existing Netlify environment variables and Apps Script deployment. Keep the existing Telegram login and passphrase flow. Test on each actual device/browser that will be used. A successful result on one device does not prove PRF support on another device.

Do not delete existing records, change KDF_SALT, or remove the passphrase.
