# UPSC Preparation Studio — Login and Countdown UI Refresh

## What changed
- Rebuilt the Telegram login screen as a responsive, full-height two-panel experience.
- Added a prominent live UPSC CSE Preliminary Examination 2027 countdown to the login screen.
- Retained and visually emphasized the countdown on the dashboard.
- Countdown target: 23 May 2027; uses the Asia/Kolkata date and refreshes while the page remains open.
- Added responsive mobile layout, accessible status messaging, and reduced-motion support.

## What did not change
- Telegram OIDC / login flow and Netlify authentication functions.
- Existing encryption, passphrase handling, PBKDF2 iteration count, AES-GCM logic, KDF salt, encrypted records, or spreadsheet structure.
- Apps Script API, Netlify API proxy, student permissions, study records, or dashboard features.

## Deploy
1. Back up the current GitHub repository and spreadsheet as usual.
2. Extract this ZIP.
3. Replace the contents of the existing GitHub repository with the contents of the `UPSC-preparation` folder, preserving the repository root layout.
4. Commit and push to the same GitHub repository connected to Netlify.
5. Wait for the Netlify deployment to finish, then test Telegram login and existing passphrase unlock.

No Netlify environment variables or Apps Script deployment changes are required for this UI-only update.

## Validation
- Inline website JavaScript syntax checked with Node.js.
- All Netlify function `.mjs` files syntax checked with Node.js.
- Existing auth and backend function files were not edited.
