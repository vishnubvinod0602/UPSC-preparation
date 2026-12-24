# v184 — Spreadsheet-only daily MCQ retrieval

- Student website calls `getDailyConceptMcqBatch`.
- Netlify forwards to the authenticated Apps Script action `readDailyMcqBatch`.
- `readDailyMcqBatch_` reads the existing `GEMINI_MCQ_POOL` rows directly.
- It validates complete 40-question banks, returns one balanced set of 10, and records per-student claims in `GEMINI_MCQ_CLAIMS`.
- It does not call Gemini, the Gemini preparation function, the scheduler, or bank-generation/activation actions.
- A script lock prevents simultaneous requests from claiming overlapping sets for the same student.
- When no bank is found, the response includes spreadsheet row count and complete-bank count to distinguish an empty/wrong spreadsheet from a bank validation or mapping issue.
- Background generation remains separate and unchanged.
