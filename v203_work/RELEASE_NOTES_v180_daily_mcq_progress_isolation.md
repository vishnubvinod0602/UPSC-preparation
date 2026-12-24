# v180 — Daily MCQ progress isolation fix

## Root cause
The daily MCQ claim function selected the globally active question-bank key instead of always using the exact plan-date/topic key supplied by the student request. Because the active pointer is global scheduler metadata, a request for one planner date could read another date's claim ledger and falsely report the student as having exhausted all 40 questions.

## Changes
- Scope every claim lookup and progress calculation to the exact requested bank key (plan date, day, subject, focus and revision date).
- Keep student claim ownership scoped to the verified Telegram user ID within that bank.
- Do not clear or rewrite existing question banks or attempt history.
- Return the actual completion and bank counts in exhausted responses instead of hardcoding `completed: 40`.
- Add regression assertions preventing the global active pointer from overriding the requested bank key and preventing hardcoded exhaustion counts.

## Validation
`npm run build` passed, including JS/Apps Script syntax validation, all existing site regressions, and the updated Gemini MCQ tests. ZIP integrity is checked separately at packaging time.

Static validation only: no live Apps Script spreadsheet, Telegram account, Netlify deployment, or browser session was available for end-to-end testing. Deploy the Netlify code and update the Apps Script backend before testing with both authorised student accounts.
