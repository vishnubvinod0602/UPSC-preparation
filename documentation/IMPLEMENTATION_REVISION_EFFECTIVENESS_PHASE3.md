# Phase 3 — Revision Effectiveness Analytics

## What changed
- Added a personal **Revision effectiveness** panel to the existing Insights / Score intelligence tab.
- Reports completed revision count, completion rate, number of revisions with a recorded recall score, and average recorded recall score.
- Breaks down average recall score by revision cycle.
- Compares topic-specific MCQ accuracy in the 14 calendar days before and after each completed revision, when each side has at least five scored attempts.
- Labels the observed difference as higher, lower, or no material change; the panel explicitly warns that this is an association and does not establish causation.

## Data and privacy
- Uses only the signed-in student's own `revision` and `progress` records.
- Reuses the existing optional `recallScore` and `completedAt` fields already written by the revision completion workflow.
- Does not introduce a new record type, change the encrypted payload format, or require Apps Script / Netlify / Google Sheets changes.
- Existing revisions without recall scores remain valid and count toward completion, but do not enter recall averages.
- Topic comparisons require exact normalized subject + topic matches and at least five correct-or-wrong attempts in each 14-day window. Unmatched or insufficient data is reported as unavailable, not zero.
- The before/after comparison is descriptive only; practice volume, test difficulty, and other factors may affect accuracy.

## Existing safeguards retained
- Passphrase authentication and encryption are unchanged.
- No KDF_SALT changes, no EncryptedRecords edits/deletions, and no setupDatabase() execution.
- Phase 1 weak-area detection and Phase 2 mock-to-syllabus correlation remain in the same source package.
