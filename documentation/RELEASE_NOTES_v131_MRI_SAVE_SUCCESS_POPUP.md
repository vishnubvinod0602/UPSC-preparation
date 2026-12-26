# v131 — MRI save/update success confirmation

## User-visible correction
- After the backend confirms an existing MRI record was updated, the website now shows a success popup titled **MRI updated**.
- If the update is confirmed but the subsequent records refresh fails, the website still shows a success popup that clearly explains the save succeeded while refresh needs retrying.
- After a new MRI submission is saved, the website shows a success popup titled **MRI saved**.
- The inline status remains available as a persistent secondary confirmation.

## Safety and data behavior
- The update success popup is shown only after the Apps Script response confirms `ok: true`, `updated: true`, and the exact record ID.
- Failed updates do not show a success popup; the edit form remains open with the failure message.
- No stored records, IDs, encryption, API secrets, Telegram configuration, or Calendar data are changed by this UI-only correction.

## Validation
- `node scripts/validate-build.mjs`
- `node scripts/test-mri-edit-save.mjs`
- `node scripts/test-mri-success-popup.mjs`
- `node scripts/test-mri-rca.mjs`
- `node scripts/test-csat-mri.mjs`
- `node scripts/verify-calendar-sync-lock.mjs`
- `node scripts/verify-calendar-event-manifest.mjs`
- ZIP integrity check

These are static/code-level checks. No live browser, Netlify, Apps Script, Telegram, or database request was made.
