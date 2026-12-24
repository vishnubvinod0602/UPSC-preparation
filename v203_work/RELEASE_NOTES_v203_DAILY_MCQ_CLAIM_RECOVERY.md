# v203 — Daily MCQ claim and session recovery hardening

## Fixes
- Scope pending Daily MCQ claim request IDs by planner date and day; do not reuse an unrelated in-memory request ID after switching planner dates.
- Store claim request IDs in a versioned keyed session-storage map so pending claims for different planner days do not overwrite each other.
- Persist the returned question batch and its claim ID in the student session before releasing the pending claim request ID. If session storage fails, retain the claim ID so retrying the request returns the same server-claimed batch.
- Prevent starting or loading another set while the current set is unanswered or its attempt/Error Lab saves are still awaiting server confirmation.
- Disable and relabel the next-set control while attempt or Error Lab saves remain pending.
- Validate restored session planner date/day shape before resuming.
- Advance service-worker cache to v203.

## Tests
- Added `scripts/test-daily-mcq-crash-recovery.mjs` for claim scoping, pending-save lockout, persist-before-clear ordering and recovery safeguards.
- Full `npm run build` passed, including all existing project regressions and the new crash-recovery test.

## Deployment
- Deploy the complete v203 ZIP to Netlify.
- No Apps Script change is required for this client-side reliability release; the existing server-side idempotent claim and record-save handlers are retained.
- Live Netlify, Apps Script and Google Sheets execution was not performed as part of local build verification.
