# v128 — CSAT MRI PDF section-wise correct/attempted format

- Updated the CSAT MRI PDF's Section-wise Performance block to show each section as `Correct / Attempted: X/Y · Accuracy: Z%`.
- Applies to Comprehension, Logical analysis, and Quantitative aptitude.
- Preserves section accuracy calculation and legacy-record handling.
- Added a regression assertion to ensure the PDF renderer keeps the correct/attempted display format.

Validation performed:
- `node scripts/validate-build.mjs`
- `node scripts/test-mri-rca.mjs`
- `node scripts/test-csat-mri.mjs`
- `node scripts/verify-calendar-sync-lock.mjs`
- `node scripts/verify-calendar-event-manifest.mjs`
- ZIP integrity check

These are static/code-level checks. No live browser, PDF print-engine, database, Netlify, Apps Script, or Telegram integration test was performed.
