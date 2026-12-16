# UPSC CSE Study Group — Corrective Release Notes

This release fixes the source-level issues identified in the ZIP audit. It deliberately does **not** perform passphrase removal, PRF key wrapping, or encryption-key migration.

## Changes

### 1. MRI record validation
- Added `mri` to the Netlify API's allowed encrypted record types.
- This now matches the Apps Script allow-list, so MRI records are no longer rejected by the Netlify validation layer.

### 2. Timer accounting
- Timer sessions now retain active work segments in a `SegmentsJSON` column.
- Pause closes the current active segment; resume starts a new segment; stop closes and saves the final segment.
- The timer log adds the `SegmentsJSON` header lazily when the timer is next stopped. Existing rows are preserved.
- Weekly totals calculate the overlap of each active segment with the requested IST week, so new sessions crossing a week boundary are split accurately.
- Running and paused sessions are included even if they have not yet been stopped.
- Legacy completed rows without segment data are retained and attributed to the week in which they started. This is a best-effort compatibility rule because older rows did not preserve pause intervals.
- Legacy timer states already active during upgrade are handled with a best-effort estimate from their stored accumulated duration; all sessions started after this release have exact segment data.

### 3. Weekly report delivery
- Monday's report now requests server-derived timer totals for both approved student IDs.
- It sends a report for both students even if one or both have not opened the website to refresh an encrypted snapshot.
- If a snapshot is missing, the report clearly labels the non-timer study metrics as unavailable rather than presenting fabricated zero values.
- Individual timer hours are shown per student. Shared group timer hours are shown once for the group and are not duplicated in the combined group total.
- The weekly sent marker is still written only after Telegram confirms successful delivery.

## Deployment instructions

1. Replace the deployed Google Apps Script source with `Apps_Script_Storage_Isolation.gs` from this release.
2. Save and deploy a **new version** of the existing Apps Script Web App deployment. Keep the existing Web App URL and `NETLIFY_API_SECRET` unchanged.
3. Deploy the Netlify project from this release.
4. Confirm the existing Netlify environment variable `ALLOWED_TELEGRAM_IDS` contains the two approved numeric Telegram IDs, comma-separated. No new secret is introduced.
5. Start, pause, resume and stop a test timer. Confirm the `StudyTimerSessions` sheet has the new `SegmentsJSON` column and that the new row contains segment data.
6. Test the weekly report function in a controlled test window and verify the Telegram message shows two student sections and one shared-timer total.

## Do not do these things

- Do not run `setupDatabase()` for this release.
- Do not change or regenerate `KDF_SALT`.
- Do not delete, rewrite, or migrate `EncryptedRecords`.
- Do not remove the existing passphrase.
- Do not change the existing passkey or encryption-key migration flow as part of this release.

## Validation performed

- `node --check` passed for `netlify/functions/api.mjs`.
- `node --check` passed for `netlify/functions/weekly-report.mjs`.
- Apps Script source passed JavaScript syntax parsing.
- A mocked weekly-report integration test passed, including missing-snapshot fallback, two student sections, shared timer total and post-delivery sent marker.
- A timer overlap helper test passed for splitting active segments at an IST week boundary.

Live Netlify, Apps Script, Google Sheets and Telegram deployment behaviour still needs to be verified after deployment.
