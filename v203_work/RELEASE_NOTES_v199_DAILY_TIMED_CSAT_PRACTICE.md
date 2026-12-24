# v199 — 30-minute daily UPSC CSAT practice

## Added
- A dedicated 30-minute timed CSAT practice challenge inside Daily CSAT Practice.
- Each set contains one original reading-comprehension passage with 3 linked questions, 3 logical-reasoning questions and 2 quantitative-aptitude questions (8 questions total).
- Gemini generation uses a validated JSON schema, model fallbacks and server-side validation for exact section counts, four distinct options and valid answer indices.
- Authenticated Netlify API action; Gemini API key remains server-side.
- Countdown begins after the set is generated; manual submission and automatic submission at 30 minutes are supported.
- Correct answers and explanations are revealed after submission.
- Each attempt is saved to the student's existing private CSAT record history, including answers, correct answers, explanations, passage, score, attempted/unattempted counts and time.
- Saved timed attempts can be reviewed from CSAT practice history.
- Service worker cache advanced to v199.

## Source transparency
Questions are newly generated in the style of UPSC CSAT previous-year questions. They are not represented as verbatim official UPSC questions or attributed to an exam year.

## Validation
- Added `scripts/test-csat-timed-practice.mjs` for question count, section distribution, schema validation, API route and UI integration.
- Full `npm run build` passed, including all existing regression suites.
- No live Gemini, Netlify, Apps Script or Google Sheets requests were made. Production generation and persistence must be checked after deployment.

## Deployment
- Deploy the complete v199 ZIP to the existing Netlify site.
- No Apps Script source change or redeployment is required for this feature.
- Retain the existing `GEMINI_API_KEY` Netlify environment variable.
