# UPSC Study Website v300 — Spreadsheet write-idempotency hardening

## Changes
- Telegram checklist writes now collapse duplicate rows for the exact student/date/task key after updating every matching historical row to the requested state. The toggle endpoint performs its read/modify/write while holding the script lock, validates the task against the daily plan, flushes, and returns verified completion state.
- Gemini MCQ registry activation now upserts one canonical row for the exact pool/date/day key, removes duplicate registry rows for that exact key, and verifies exactly one active record. Other banks, question rows, and student claims are retained.
- Weekly report snapshot writes now update one canonical student/week row and consolidate duplicate rows for that exact key. Other weeks/students are retained.
- Website and Telegram timer display code from v299 remains timestamp-derived and continuously refreshed.

## Validation
- Apps Script source passed Node V8 syntax parsing (`node --check` via stdin).
- v300 write-idempotency static test passed.
- v299 continuous timer/checklist test passed.
- v298 checklist persistence test passed.
- v293 calendar compatibility test passed after version expectation update.
- Full `npm run build` was not run: this extracted source has no `node_modules`, and dependency installation/lockfile resolution was unavailable in the prior attempt. No clean-install claim is made.

## Important deployment and data-safety notes
- This ZIP contains source changes only. It has not been deployed to Netlify or Google Apps Script, and the live Google Sheet/Telegram/Calendar services were not reachable for integration verification.
- Historical duplicate rows in the exported workbook have not been edited. The new code prevents/reduces duplicates on subsequent writes for the covered keys; it does not automatically rewrite CA daily question indexes or claim history because those indexes are referenced by existing student claims. Those rows require a claim-aware migration with a verified backup.
- The exported spreadsheet is a point-in-time copy. Live data reconciliation and event deletion require authorized live Google Drive/Calendar access and an explicit backup/cleanup run.
