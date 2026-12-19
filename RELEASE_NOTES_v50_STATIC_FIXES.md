# UPSC Prelims Preparation Studio — v50 static fixes

This release applies the corrections identified in the v49 static implementation audit.

## Changes

1. **Timer recovery:** timer refreshes requested during an in-flight timer action or poll are now queued. Failed timer mutations release their action lock before an authoritative refresh is attempted, preventing the previous refresh guard from silently skipping recovery.
2. **Checklist reconciliation:** checklist refreshes requested while another refresh is running are queued. After a successful checklist mutation, the Mini App reconciles both the personal checklist and partner summary from the authoritative API response.
3. **Loader branding:** the main website loader now includes the requested `LABASNA` branding.
4. **Passkey/session safety:** the existing security gate is preserved. A valid session with no locally cached encryption key remains locked until the user explicitly unlocks it; an expired session requires sign-in again. The separate passkey dialog remains user-triggered and is not automatically opened on page load. No encryption bypass or cross-session key reuse was introduced.

## Validation

- `node scripts/validate-build.mjs` — passed.
- `node scripts/verify-calendar-sync-lock.mjs` — passed.
- 108 project files included in static build validation.
- No live website, Telegram, Netlify, Google Sheets, or Apps Script requests were made.

## Deployment

Deploy the complete project directory using the existing Netlify configuration. Existing environment variables and the deployed Google Apps Script backend remain required. No Apps Script redeployment is required for these frontend-only corrections.
