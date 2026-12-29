# UPSC Study Website v301 — Admin Spreadsheet Cleanup Point

## Added
- Added an administrator-only **One-point sheet cleanup** panel to the Admin Command Center.
- Scan action previews duplicate counts without modifying data.
- Repair action requires explicit typed confirmation and archives duplicate rows to `AdminCleanupArchive` before deleting duplicate rows.
- Safe duplicate consolidation targets only `TelegramChecklistProgress` (user/date/task), `WeeklyReportSnapshots` (week/student), and `GEMINI_MCQ_BANK_REGISTRY` (pool/date/day). The newest row is retained.
- Netlify API enforces administrator authentication; Apps Script independently enforces administrator access and a script lock.

## Explicitly excluded
- Encrypted student records, MCQ claims, Current Affairs claims and question payloads, Gemini/CSAT question pools, PYQ repository, and Google Calendar events are not modified by this cleanup point.
- Current Affairs duplicate payload/index reconciliation, claim repair, Gemini provider failures, timer live verification, and calendar event reconciliation remain separate tasks requiring dedicated logic and/or live integration tests. The button does not claim to repair every possible sheet issue.

## Verification
- `npm run build` passed, including the new v301 regression test.
- No live Apps Script or Google Sheet request was made. Deploy Apps Script and Netlify source before using the control.
