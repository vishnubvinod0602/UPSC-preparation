# v359 · Daily GS bank integrity and diagnostics

## Changes
- Centralized server-side validation for the exact 40-question GS bank contract: ten required JSON properties, four distinct options, valid answer index, explanation/concept metadata, four misconception entries, unique stems, and exactly eight questions in each of the five UPSC categories.
- Reused the validator for manual Excel imports and Gemini-generated bank saves, reducing divergent validation paths.
- Strengthened published-bank completeness checks so malformed question payloads and duplicate stems cannot pass activation.
- Added an administrator-only, read-only daily GS diagnostic. It reports pool row/index integrity, malformed rows, duplicate stems/indexes, five-category counts, registry mapping counts, and claim-row count. It does not modify question banks, claims, attempts, or student records.
- Added a “Check published bank” control to the existing admin Excel publishing panel.
- Preserved the existing `GEMINI_MCQ_POOL`, `GEMINI_MCQ_BANK_REGISTRY`, `GEMINI_MCQ_CLAIMS`, student question display, 10-question delivery, idempotent claim flow, and existing attempt/Error Lab storage.

## Validation
Run `node scripts/test-v359-gs-bank-redesign.mjs` and the full `npm run build` suite.
