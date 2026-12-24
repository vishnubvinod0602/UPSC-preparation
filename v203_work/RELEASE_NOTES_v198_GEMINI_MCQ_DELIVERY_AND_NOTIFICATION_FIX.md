# v198 — Daily MCQ five-category delivery and availability fix

## Fixes
- Every student-facing 10-question set is now selected by category, with exactly 2 Easy, 2 Hard, 2 UPSC PYQ Easy, 2 UPSC PYQ Hard, and 2 UPSC 2027 Expected Level questions.
- Student delivery verifies the published 40-question bank has the exact overall totals before saving a claim.
- The selected set is checked again for the exact five-category distribution before the claim is persisted.
- The legacy `claimGeminiMcqBatch` action now delegates to the same validated delivery path, avoiding a second, inconsistent selector.
- Set 1 availability notices have been removed. The website serves only an activated, complete bank, so the Telegram availability notification is sent only after all 40 questions have passed validation and activation.
- Updated student-facing instructions and status messages to explain the complete-bank publication gate and the exact five-category mix.
- Student-delivery and scheduler completion logs now report all five category counts.
- Updated the service-worker cache identifier to `upsc-studio-shell-v198`.

## Verification
- `npm run build` passed, including static implementation validation, JavaScript/Apps Script syntax checks, CSS/design/navigation tests, MCQ validation, scheduler timeout and midnight reset tests, readiness tests, MRI tests, Error Lab tests, and Daily MCQ history persistence tests.
- Tests include assertions for exact per-set category selection, exact delivered category counts, complete-bank validation, updated instructions, and removal of premature Set 1 announcements.
- No live Netlify, Gemini, Google Apps Script, Telegram, or Google Sheets requests were performed. Deploy and verify those integrations in the target environment.
