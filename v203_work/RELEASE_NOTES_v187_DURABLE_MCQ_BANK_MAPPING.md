# v187 — Durable date-specific MCQ bank mapping

## Changes
- Added `GEMINI_MCQ_BANK_REGISTRY`, mapping an immutable bank ID/PoolKey to exact planner date and day.
- Background bank activation now writes/updates the registry and archives a previous revision for the same date/day without deleting its questions or claims.
- Student retrieval and admin progress reset resolve only through the exact date/day mapping; they never select a bank just because it is the only complete bank.
- Added one-time legacy migration only when the registry is empty and exactly one complete 40-question bank exists. The first exact date/day request registers that legacy bank; after that, unmapped dates cannot inherit it.
- Added validation for malformed, duplicate, out-of-range, and non-contiguous student claim indexes before delivering another set.
- Existing PoolKey values and claim rows remain unchanged. No Gemini call was added to student retrieval.

## Deployment
1. Deploy the complete ZIP to Netlify.
2. Replace the Apps Script backend with `backend/apps-script/Google_Apps_Script_Backend.gs` and deploy a new web-app version.
3. The registry sheet is created automatically on first use. Do not clear `GEMINI_MCQ_POOL` or `GEMINI_MCQ_CLAIMS`.
