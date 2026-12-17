# UPSC Prelims Dashboard — Consolidated Project

This is the single consolidated project folder. There is no separate `timer-work` or duplicate `UPSC-preparation` project folder.

## Netlify deployment
Deploy this folder (`UPSC-Prelims-Dashboard`) as the Netlify site root. It contains `netlify.toml`, `package.json`, `public/`, and `netlify/functions/`.

## Google Apps Script
Use `Apps_Script_Storage_Isolation.gs` from this same folder as the Apps Script source. Deploy a new web-app version using the existing deployment settings.

## Safety
- Back up the Google Sheet before any reset operation.
- Do not run `setupDatabase()` as part of this update.
- Do not change `KDF_SALT`.
- This package has been checked statically; no live website, Telegram, Apps Script, or spreadsheet operations were run.

## Key fix
The token-specific reset cancellation and shared-lock confirmation/cancellation logic are included in the Netlify function and Apps Script source in this folder.
