# Reset Confirmation Race Fix

This update corrects the cancellation/confirmation race in the Telegram admin reset workflow.

## Changes
- Cancellation callback data now includes the exact server-issued confirmation token.
- Apps Script cancellation validates the admin identity, token and expiry.
- Prepare, cancel and consume operations use the same ScriptLock, making cancellation and confirmation mutually exclusive.
- A stale Cancel button cannot cancel a newer reset confirmation.
- If confirmation has already been consumed, cancellation returns `cancelled: false`; Telegram no longer claims that the reset was cancelled.
- The Back-to-timer action no longer attempts to cancel an unrelated pending confirmation.

## Files changed
- `UPSC-preparation/Apps_Script_Storage_Isolation.gs`
- `UPSC-preparation/netlify/functions/telegram-timer.mjs`

## Deployment
1. Deploy the updated Netlify package.
2. Replace the existing Apps Script source with the included `Apps_Script_Storage_Isolation.gs`.
3. Deploy a new Apps Script web-app version using the existing deployment settings.
4. Back up the spreadsheet before any destructive reset.

Do not run `setupDatabase()` and do not change or regenerate `KDF_SALT`.

Static syntax/source checks only. No live Telegram, Apps Script or destructive reset operation was executed.
