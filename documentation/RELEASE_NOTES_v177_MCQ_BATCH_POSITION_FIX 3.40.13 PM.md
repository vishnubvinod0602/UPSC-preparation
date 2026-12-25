# v177 — Daily MCQ batch-position error fix

## Root cause
`claimGeminiMcqBatch_` calculated the next batch difficulty mix before checking whether the student had already consumed all 40 questions. At 40 completed questions, it passed position `40` to `geminiExpectedBatchMix_`, which only accepts `0`, `10`, `20`, or `30`, causing `Invalid daily MCQ batch position.`

## Fix
- Check the completed 40-question state before calculating a next batch position.
- Return an explicit `exhausted` result for students who have completed all 40 questions.
- Handle that result in the Netlify API without triggering unnecessary background generation.
- Show a clear completion message in the website instead of a generation-pending message.
- Reject partial/misaligned student claim checkpoints with a specific integrity error.
- Harden batch-mix position validation.
- Added regression assertions for the completed-state ordering and exhausted flow.

## Validation
`npm run build` passed all project validation and regression tests, including Gemini MCQ bank tests. No live Apps Script, Google Sheets, Gemini, Telegram or Netlify requests were made.
