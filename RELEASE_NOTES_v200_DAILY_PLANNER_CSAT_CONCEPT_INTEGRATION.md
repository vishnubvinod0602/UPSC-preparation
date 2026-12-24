# v200 — Daily Planner CSAT Concept integration

## Behaviour
- Daily Concept MCQ detects a planner day labelled `CSAT MCQ Concept` in its subject, focus or phase.
- On those days, the normal GS 40-question bank is bypassed; the learner is routed to the 30-minute CSAT challenge from the Daily Concept MCQ card.
- Gemini creates a current-affairs-linked UPSC concept note using the selected planner date, subject and focus.
- Exactly 10 questions are generated and validated: 2 passage-linked comprehension questions (one question per distinct passage), 5 logical-reasoning questions and 3 quantitative-aptitude questions.
- Both passages and the concept note are displayed before/alongside the question sections. The timer begins after the set is generated and validated.
- Submission or timeout reveals correct answers and explanations. The attempt stores the concept note, passages, question-level answers, score, attempted/unattempted totals and elapsed time in the student's CSAT records.
- A successful CSAT attempt marks the Daily Concept MCQ checklist complete. The checklist mirror cannot mark completion if the attempt save fails.
- The standalone CSAT Daily Practice entry also uses the same 10-question set.

## Source transparency
- Questions and concept notes are AI-generated, not verbatim official UPSC PYQs.
- The generator is instructed not to invent recent dates, statistics, reports, schemes or events. Current-affairs factual accuracy still requires review against authoritative sources.

## Validation
- Updated CSAT schema and strict 2 + 5 + 3 distribution validation.
- Regression test checks two passages, ten unique question IDs, five logical questions, three quantitative questions, current-affairs concept integration, planner routing and API response.
- Full `npm run build` passed.
- No live Gemini, Netlify or record-storage requests were made.

## Deployment
- Deploy the complete v200 ZIP to the existing Netlify site.
- No Google Apps Script redeployment is required; the CSAT generation endpoint is in the Netlify function.
- Retain the existing `GEMINI_API_KEY` Netlify environment variable.
