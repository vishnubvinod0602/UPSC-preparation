# v225 — CSAT single-request 40-question bank

- Full CSAT planner days now generate all 40 questions in one Gemini request and persist one immutable shared bank record.
- Students continue to receive four balanced 10-question sets. Each set contains 4 passage-comprehension questions (2 passages × 2 questions), 2 logical-reasoning questions, 2 quantitative-aptitude questions and 2 decision-making questions.
- The eight passages are independently validated; all 40 question stems must be unique within the bank.
- Apps Script rejects a new full CSAT bank if any normalized question stem repeats a previously stored CSAT question, including legacy 4×10 banks.
- Existing non-CSAT planner-day CSAT mini banks remain four questions with their existing category mix.
- Existing published question-bank rows are preserved. A new versioned pool key is used for the new single-record bank schema.
- CSAT uses the shared `GEMINI_API_KEY` and its separately selectable `GEMINI_CSAT_MODEL`; PIB grounding continues to apply to the current-affairs concept note, not the independent comprehension passages.
- Service-worker cache advanced to v225.

## Verification

- Full `npm run build` and all regression tests passed.
- No live Gemini, Netlify or Apps Script deployment was performed as part of the local build.
