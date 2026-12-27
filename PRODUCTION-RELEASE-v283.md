# UPSC Study Website — Production Release v283

## Daily Concept MCQ: combined GS + Current Affairs; CSAT isolated

### Student-facing workflow
- Daily Concept MCQ is presented as one combined practice area for planner-subject GS and administrator-imported Current Affairs.
- Both question sections use the same selected date and the same Daily Concept MCQ load action.
- On a valid planner date with a GS subject, the daily allocation is 10 GS questions plus 5 Current Affairs questions.
- On a date without a planner entry, the daily allocation is 15 Current Affairs questions.
- The GS bank remains a 40-question bank delivered 10 at a time with the configured difficulty/PYQ-style distribution.
- Current Affairs remains sourced exclusively from the active administrator-imported JSON bank and retains no-repeat claims, source metadata, attempt saving and Error Lab integration.

### CSAT isolation
- Daily Concept MCQ API does not retrieve, inspect, generate or allocate CSAT questions.
- CSAT remains exclusively in Daily CSAT Practice, with its separate Gemini bank, timer, attempts, scoring and history.
- Existing CSAT features are preserved; they are not deleted or embedded in Daily Concept MCQ.

### Reliability retained
- Stable request IDs and no-repeat question claims.
- Encrypted record size validation and chunked persistence.
- Durable operational/error logging.
- Separate save recovery for GS and Current Affairs attempts.
- Existing administrator tools, PYQ JSON import, planner, dashboards, Telegram authentication and mock workflows are retained.

## Deployment

1. Replace the repository contents with this v283 release.
2. Deploy the Apps Script project as a new version and update the existing Web App deployment to that version, so the backend matches this release.
3. Deploy the Netlify site from the updated repository.
4. Confirm the deployed frontend and Apps Script deployment are both updated; then sign in and test a planner GS date and a date without a planner entry.
5. Verify Daily CSAT Practice separately. Do not clear the Current Affairs daily bank or claim sheets to reset student progress.

## Validation

`npm run build` completed successfully, including static implementation validation and the full regression suite through v283. This validates source/build checks only; no live Apps Script or Netlify deployment was performed.
