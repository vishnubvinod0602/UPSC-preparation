# v368 — Daily GS bank mix validation correction

## Issue
The background scheduler reported Easy 16/8 and Hard 16/8 even when the five `upscCategory` buckets were correctly balanced at eight each. `getGeminiMcqPool` counted `difficulty` labels directly, while the scheduler's intended distribution is category-derived: `EASY` -> Easy, `HARD` -> Hard, and the three UPSC-level categories -> UPSC-level.

## Fix
Pool readback now derives the aggregate difficulty counts from the canonical `upscCategory` field using the same category-to-difficulty mapping as student delivery and pool diagnostics. Per-category counts are canonicalized before aggregation. This aligns scheduler validation with the five-category bank contract and prevents PYQ-style Easy/Hard questions from inflating the Easy/Hard totals.

## Safety
- No question rows are deleted, rewritten, or auto-published by this fix.
- Existing 40 saved questions remain intact.
- Activation still requires exactly 8 questions in each of the five categories.
- The scheduler re-reads and validates the saved bank before activation.

## Validation
Full `npm run build` passed, including static validation and the existing Gemini MCQ, scheduler, bank distribution, GS category normalization, student batch and regression suites. No live service requests were made.
