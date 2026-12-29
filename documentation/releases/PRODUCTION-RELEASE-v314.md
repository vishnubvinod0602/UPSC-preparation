# UPSC Study Website v314 — Individual daily checklist for today and previous dates

## Changes
- Expanded the website checklist date selector to accept today and any valid previous study-plan date; future dates remain blocked.
- Every published task has its own checkbox and is persisted independently.
- Today's changes use the standard `setTelegramChecklist` endpoint and do not prompt for the previous-day access code.
- Previous-date changes continue to use `setPreviousDayChecklist` and require the administrator-configured access code for every change.
- Failed saves revert the checkbox state and display the server error; successful saves display the returned completion count.

## Verification
- Added `scripts/test-v314-daily-checklist-today-and-previous.mjs`.
- Full `npm run build` regression chain passed.
- Static validation reports no live service requests; production Google Apps Script connectivity still requires deployment verification.
