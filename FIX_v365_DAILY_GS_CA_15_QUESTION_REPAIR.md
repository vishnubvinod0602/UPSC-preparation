# v365 Daily GS + Current Affairs 15-question repair

## Scope
This is a focused repair on top of the supplied v364 source. Existing GS, CSAT, question-bank, history, encryption, and student-account flows are retained.

## Changes
- Added a Current Affairs-specific, count-scoped idempotency key (`<GS request id>_ca_<required count>`), preventing older 15-question CA-only claims from colliding with the 5-question CA allocation on planner GS days.
- Returned the CA claim request ID in the API response and used it when rendering/restoring the CA attempt.
- Added a combined-paper readiness banner. The UI reports a complete 15-question paper only when the 10-question GS session and the exact 5-question CA session are both rendered.
- Added strict CA batch-size validation for 5-question combined papers and 15-question CA-only papers.
- Preserved the existing CA-only 15-question fallback and numbering.

## Validation
- `npm run build` passed after the repair.
- v362/v365 combined GS+CA rendering and independent-claim regression passed.
- v284 Daily MCQ rendering regression passed.
- v364 GS/CA replacement and rollback regression passed.

## Deployment note
Deploy the Netlify project and the updated Apps Script backend from this archive together. No production spreadsheet, encryption salt, student records, or credentials were modified by this source repair. Live production integrations still need staging verification.
