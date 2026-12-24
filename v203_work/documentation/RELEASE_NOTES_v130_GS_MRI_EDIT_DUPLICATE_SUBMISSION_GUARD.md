# v130 — GS MRI edit completion and duplicate-submission guard

## Audit finding
The v129 save path correctly verified the Apps Script update acknowledgement and refreshed records, but it cleared the edit record ID while leaving the submitted form values populated. A second click could therefore create a new MRI record instead of updating the original.

## Fix
- After the backend confirms an MRI update, exit edit mode and clear the submitted form values.
- Keep the existing behavior that preserves the edit form when the server rejects the update.
- Keep the locally updated history visible if the follow-up refresh fails.
- Added a regression assertion for the confirmed-save cleanup path.

## Validation
- `npm run build` includes build validation, MRI RCA, MRI edit-save, CSAT reconciliation, calendar sync-lock, and exact event-manifest checks.
- ZIP integrity checked after packaging.
- No live browser, Netlify, Google Apps Script, or database test was performed.

## Data safety
No records, database rows, passkeys, credentials, Script Properties, Calendar events, or environment secrets were reset or deleted.
