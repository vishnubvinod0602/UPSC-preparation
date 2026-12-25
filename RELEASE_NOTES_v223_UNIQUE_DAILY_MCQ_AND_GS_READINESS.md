# v223 — Unique daily MCQs and GS readiness integration

- Added normalized question-stem duplicate detection to Gemini batch validation.
- Added a server-side global uniqueness gate before daily MCQ bank writes. It checks the incoming batch against every previously saved bank and rejects repeated stems before appending rows.
- Daily Gemini MCQ accuracy now contributes to the GS readiness index as soon as at least one daily MCQ answer has been recorded; the component retains its 5-point weight and uses submitted correct/wrong answers.
- Added regression coverage for duplicate stems and readiness inclusion.
- Updated the service-worker shell cache to v223.
- Verification: `npm run build` passed. No live Gemini, Netlify, Telegram or Apps Script requests were made.

Note: uniqueness is enforced on normalized question stems (case, Unicode normalization, punctuation and whitespace insensitive). Semantic paraphrases with materially different wording cannot be proven identical by this deterministic check.
