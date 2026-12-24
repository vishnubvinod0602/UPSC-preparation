# v129 — GS MRI edit-save reliability fix

## Root cause
The MRI edit path called the shared `replaceRecord()` API helper and then immediately rendered the MRI history from the existing in-memory `allRecords` cache. Unlike other edit flows, it did not refresh the records after the server update. This could make an accepted edit appear not to have saved. The MRI edit branch also did not catch and display update errors, leaving failures as unhandled promise rejections.

## Fix
- `replaceRecord()` now returns the Apps Script update acknowledgement.
- MRI edit verifies `{ ok: true, updated: true, recordId }` before treating the edit as committed.
- After server confirmation, the updated record is applied to the local cache immediately and the history/dashboard are redrawn.
- The app then refreshes saved records from the backend.
- If the backend update fails, the edit form stays open, the button is re-enabled, and a clear error is shown.
- If the update succeeds but the follow-up refresh fails, the saved local values remain visible and the status clearly distinguishes save success from refresh failure.
- Added a regression check to the build for the update acknowledgement, local cache update, refresh, and failure recovery path.

## Validation
- `npm run build` passed: build validation, MRI RCA tests, CSAT reconciliation tests, calendar protocol checks, and calendar manifest checks.
- GS/CSAT MRI edit-save regression checks passed.
- ZIP integrity checked after packaging.
- No live browser, Netlify, Google Apps Script, or database test was performed.

## Data safety
No records, database rows, passkeys, credentials, Script Properties, Calendar events, or environment secrets were reset or deleted. Existing MRI records remain in place.
