# v204 — Shared Daily CSAT Concept Bank and Gemini 429 Backoff

## Behaviour

- CSAT MCQ Concept planner days are routed into the Daily Concept MCQ section.
- CSAT now uses a separate shared, pre-generated 40-question bank: four 10-question batches per planner date/day/revision.
- Every batch is validated as exactly 2 passage-comprehension questions (one question per passage), 5 logical-reasoning questions and 3 quantitative-aptitude questions.
- Students retrieve batches from the Apps Script spreadsheet bank; student API requests do not invoke Gemini.
- Students receive their own sequential four-set cycle and may repeat the shared bank in unlimited cycles. Claim requests are idempotent.
- Each saved attempt retains the bank ID, set number, concept, passages, source references, answers, score and explanations.
- The 30-minute timer, refresh recovery, answer persistence, save retry and daily checklist integration remain in place. A next-set control appears only after the prior attempt is confirmed saved.

## Background generation and quota handling

- Added `gemini-daily-csat-scheduler`, scheduled every five minutes.
- On CSAT planner days, the GS daily MCQ scheduler skips its own bank and the dedicated CSAT scheduler prepares four batches in the separate `GEMINI_CSAT_POOL` sheet.
- `GEMINI_CSAT_CLAIMS` stores per-student batch claims.
- Current-affairs claims require Google Search grounding metadata and source references.
- HTTP 429 now stops model hopping, reads `Retry-After`, stores a date-scoped retry deadline in Apps Script properties, and retries only after the deadline on a later scheduled run.
- Completion notification uses the existing durable notification claim mechanism.

## Deployment

1. Deploy the full v204 ZIP to Netlify.
2. Replace `backend/apps-script/Google_Apps_Script_Backend.gs` in the existing Apps Script project and deploy a new web-app version.
3. Keep the existing Gemini API key, Apps Script URL/secret, Telegram notification settings and other environment variables.
4. The first scheduler run on a CSAT planner day creates `GEMINI_CSAT_POOL`, `GEMINI_CSAT_CLAIMS` and the date-scoped retry property as needed. No manual sheet creation or clearing is required.

## Verification

- `npm run build` passed, including inline JavaScript, Apps Script syntax, existing regression tests, shared CSAT bank routing/validation and mocked HTTP 429 backoff tests.
- No live Gemini, Netlify, Apps Script or Google Sheets calls were performed. Production generation and persistence must be verified after deployment.
