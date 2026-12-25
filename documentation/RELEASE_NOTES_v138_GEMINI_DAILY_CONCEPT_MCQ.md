# v138 — Gemini daily concept MCQ generator

- Added daily-plan date selection and 5/10 question generation in the 108-day plan.
- Uses selected day's phase, subject and focus as the only study-topic context.
- Added concept-diagnostic prompt design and structured JSON validation.
- Added server-side authenticated Gemini integration; API key remains in Netlify environment.
- Added one-question-at-a-time answering, explanations and distractor misconception feedback.
- Incorrect answers are encrypted and automatically saved as unresolved private Error Lab records.
- Added retry-safe error-save acknowledgement and no-duplicate behavior after confirmed save.
- Added `GEMINI_API_KEY` to environment template and health checks; optional `GEMINI_MODEL`.
- Advanced service-worker cache to v138.
- Added unit/static regression tests and deployment guide.
- No Apps Script source or data schema changes.
