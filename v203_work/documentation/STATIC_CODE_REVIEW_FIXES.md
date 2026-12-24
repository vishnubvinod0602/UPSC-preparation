# Static Code Review Fixes — December 2026

This update addresses the reset-control issues identified during static source review.

## Changes made

1. Removed the unverified `Sheet1` entry from Record Reset. Only explicitly named platform data sheets are cleared. `PasskeyCredentials` and `AppMeta` are preserved.
2. Record Reset now removes `WEEKLY_REPORT_SENT_` metadata rows so deleted weekly snapshots are not treated as already delivered. Other `AppMeta` configuration, including `KDF_SALT` and schedules, is retained.
3. Week Reset now calculates the ISO weekday using `Utilities.formatDate(..., "Asia/Kolkata", "u")`, avoiding dependence on the Apps Script project timezone.
4. Reset confirmations now use a server-issued random token bound to the admin and reset scope. Tokens expire after five minutes, are consumed before the destructive operation, and cannot be replayed. Cancel and Back invalidate the pending token.
5. Successful reset operations are written to a dedicated `AdminResetAudit` sheet. If audit logging fails after a reset, the result explicitly reports `auditLogged: false` and the Apps Script log records the error.
6. The Telegram completion message now reports whether the reset audit was recorded.

## Preserved

- Existing dashboard layout, collapsible sidebar, learning modules and navigation IDs.
- Existing passphrase authentication and passkey credential data.
- `KDF_SALT`, AppMeta configuration and login/admin identity data.
- Existing encrypted records are not migrated or rewritten by this update.

## Deployment notes

- Deploy the updated Netlify function and copy the updated `Apps_Script_Storage_Isolation.gs` into the existing Apps Script project; deploy a new Apps Script web-app version using the existing deployment configuration.
- Do not run `setupDatabase()` and do not change or regenerate `KDF_SALT`.
- Back up the spreadsheet before using any reset.
- Static syntax and source-integrity checks do not establish live Telegram, Apps Script or spreadsheet behavior. Perform controlled verification in a backed-up test copy before production use.
