# UPSC Study Website v316 — Timer and Build Validation Corrections

## Corrections
- Updated the build validator to check the current atomic timer transition contract (`changed`, `action`, `previousStatus`, `previousElapsedMs`, `logged`, and `duplicateLog`) rather than an obsolete v-era contract.
- Strengthened timer logger regression coverage for explicit End-only persistence, paused-time accounting, read-after-write confirmation, idempotent retry, and weekly summary integration.
- Preserved the user's requested behavior: timer sessions are saved only after the student presses End. No page-close, navigation, unload, or visibility-change auto-save was added.

## Deployment
Deploy the Netlify frontend/functions and the Google Apps Script backend together if the Apps Script source changes in a future release. This release updates validation and tests; it does not require a new Apps Script deployment solely for the validator correction.
