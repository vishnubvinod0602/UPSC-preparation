# Telegram Mini App v41 — editable student display names

- Added a Settings control inside the Telegram Mini App. Each student can edit their own display name (2–60 characters).
- Names are stored in the existing Apps Script metadata sheet under a key scoped to the verified Telegram user ID.
- The saved name is used in partner progress and timer start/end announcements.
- Telegram account name/username is used until a custom name is saved. No `TELEGRAM_STUDENT_1_NAME` or `TELEGRAM_STUDENT_2_NAME` environment variables are used.
- No new sheet, secret, environment variable, or student identity selector is introduced. Existing access control and student data isolation remain in place.

## Deployment
1. Deploy the complete v41 site to Netlify.
2. Replace the canonical `Google_Apps_Script_Backend.gs` with the v41 file and deploy a new Apps Script web-app version.
3. Keep existing environment variables, spreadsheet, encryption salts and secrets unchanged. Do not run `setupDatabase()`.

Static build validation only; live Telegram, Netlify, Apps Script and Sheets behavior must be checked after deployment.
