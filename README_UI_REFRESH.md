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

## MRI dashboard visualisations

The dashboard now renders personal MRI analytics from the signed-in student's saved `mri` records:
- GS / ART and CSAT score trend (out of 200)
- Average GS / ART self-assessment ratings (content coverage, conceptual clarity, question practice)
- Root-cause question counts (carelessness, overthinking, negative mindset, narrow mindset, lack of content, miscellaneous)
- CSAT preparation/practice/stress ratings and three-round accuracy where recorded

The graphs intentionally use only the signed-in student's MRI records. Personal reflections, other reasons, mentor feedback and action plans are not exposed in the charts or student comparison. Empty states are shown until enough corresponding data is recorded. Charts are rendered as responsive inline SVG and add no external charting dependency.
