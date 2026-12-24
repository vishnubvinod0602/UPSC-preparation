# Static implementation corrections

This package includes focused source corrections based on the static audit.

## Corrected in this package
- Navigation dropdown now supports Escape-to-close, outside-click closing, focus movement into the menu, focus return to the menu button, and inert/aria-hidden handling while closed.
- Navigation buttons are grouped in a dedicated container so the closed menu is not keyboard-focusable.
- Signed-in account strip is compacted without hiding the encrypted-record unlock instructions or controls.
- PWA shell cache version is `upsc-studio-shell-v7`; local Adminator and Hummingbird CSS files are included in the app shell.
- WebAuthn relying-party settings can be configured per Netlify deployment using `WEBAUTHN_RP_ID` and `WEBAUTHN_ORIGIN`. Production defaults remain the current production domain.

## Netlify environment variables for passkeys
For the production site, set:
- `WEBAUTHN_RP_ID=upscvishnuprep.netlify.app`
- `WEBAUTHN_ORIGIN=https://upscvishnuprep.netlify.app`

For a custom domain, set the RP ID to that exact hostname and origin to its exact HTTPS origin. Passkeys registered for one RP ID do not automatically work on another hostname. Do not use preview deploy hostnames for production passkey registration.

## Not represented as solved by this static patch
- A strict CSP requires removing inline event handlers/scripts/styles and replacing broad external HTTPS allowances with explicit origins/nonces/hashes. This package retains a compatibility CSP to avoid breaking existing features.
- Encryption key architecture, server-side ownership enforcement, destructive reset recovery, scheduled-job idempotency, and analytics correctness require dedicated security/logic review and integration tests. Syntax checks cannot establish these properties.
- No live browser, Telegram, Netlify, Apps Script or Google Sheets operation was performed.
