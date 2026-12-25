# MRI Delete Race and Refresh Fix

## Changes

1. `updateOrDeleteRecord()` now validates the record ID and action, then acquires `LockService.getScriptLock()` before reading the records sheet.
2. Record lookup, owner/type checks, row-number resolution, update/delete mutation, and `SpreadsheetApp.flush()` all occur while holding the same script lock used by `saveRecord()`.
3. The lock is always released in `finally`, including when the record is missing, ownership is rejected, or a spreadsheet operation fails.
4. Delete returns an explicit `{ok:true, recordId, deleted:true}` confirmation. The frontend treats an explicit unsuccessful response as failure.
5. `refreshAll({throwOnError:true})` can propagate refresh failures to the delete workflow while preserving the existing alert behavior for all other callers.
6. After the backend confirms deletion, the frontend removes the record from its in-memory list and refreshes MRI history/dashboard immediately. A subsequent refresh failure is reported as “deletion succeeded, refresh failed”, not as a failed deletion.

## Validation

- `npm run build` passed.
- Project JavaScript / Apps Script syntax checks passed.
- Calendar sync lock static protocol checks passed.
- No live Google Sheets, Apps Script, Netlify, or student-account requests were made.

## Deployment

Because the Apps Script backend changed, deploy both components:

1. Replace the existing Apps Script source with `Google_Apps_Script_Backend.gs` and deploy a new Web App version.
2. Deploy the complete ZIP to the existing Netlify site.
3. Preserve all existing Script Properties, Netlify environment variables, credentials, encryption settings, student registrations, and records.
