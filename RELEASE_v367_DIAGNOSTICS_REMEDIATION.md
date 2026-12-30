# Release v1.0.367 — Diagnostics remediation

## Changes
- Corrected the Admin System Diagnostics deployed-release check. It now compares the API release against the same `1.0.367` diagnostic release constant; the v366 report's false warning (expected and reported versions both 1.0.366) is fixed.
- Advanced the service-worker cache key to `upsc-studio-shell-v367` so the updated diagnostic code is not hidden by the prior shell cache.
- Retained the guarded, administrator-confirmed `SentNotifications` repair action. It only changes A1 from `Date` to `CreatedAt` when the other three headers exactly match `Type`, `Recipient`, and `Status`; no notification rows, `EncryptedRecords`, or `KDF_SALT` are changed.
- Added a release remediation regression test.

## Actions required after deployment
1. Deploy the v367 ZIP to Netlify and deploy the matching Apps Script source to the existing Apps Script Web App. The storage repair action is only effective once the updated Apps Script deployment is active.
2. Sign in as administrator, open Admin Command Centre → Operations, run **Check spreadsheet structure**, then select **Repair known notification header** and confirm. Re-run the storage diagnostic and verify `SentNotifications.headersMatch=true`.
3. The diagnostic report showed HTTP 429 quota/rate-limit responses for all five Gemini credentials. Code cannot create provider quota or billing capacity. In Google AI Studio, check each key's project, billing, model access and rate limits. Replace or restore exhausted credentials, update Netlify environment variables, redeploy, and run the live Gemini test again.
4. Verify the configured `GEMINI_MODEL` is a currently supported model enabled for each project. Do not assume changing the model alone resolves HTTP 429 quota exhaustion.
5. Re-run diagnostics and validate actual GS daily composition (10 GS + 5 CA), CSAT generation, dashboard analytics, and student account isolation using staging accounts.

## Safety
- Do not run `setupDatabase()` as a repair shortcut.
- Do not delete, recreate, or reset `EncryptedRecords`, `AppMeta`, or `KDF_SALT`.
- The SentNotifications repair is intentionally narrow and will refuse any header layout other than the exact known legacy layout.
- A passing source build does not prove live Gemini quota, spreadsheet deployment, Telegram delivery, calendar writes, or student data isolation.
