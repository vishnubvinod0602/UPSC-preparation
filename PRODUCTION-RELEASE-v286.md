# UPSC Study Website v286 — Daily MCQ source distribution correction

## Exact Daily Concept MCQ routing

- **Regular GS planner day:** 10 published Gemini-generated planner GS questions + 5 imported Current Affairs questions.
- **CSAT planner day:** 15 imported Current Affairs questions. CSAT aptitude practice remains exclusively in the dedicated CSAT workspace and is never retrieved by Daily Concept MCQ.
- **No planner entry:** 15 imported Current Affairs questions.

Current Affairs questions continue to come exclusively from the active administrator-imported JSON bank. Existing per-student/per-date no-repeat claims are preserved. The frontend now renders the Current Affairs batch for planner dates as well as dates without a planner entry, and the displayed daily summary reports the correct mix.

## Validation

- `npm run build` passed.
- Includes v286 routing regression test for all three date types.
- Full existing regression suite passed.
- No live deployment or live service request was performed.

## Deployment

This change modifies the Netlify API function and frontend. Deploy the v286 repository to Netlify. **No Google Apps Script redeployment is required.** Keep existing `CURRENT_AFFAIRS_CLAIMS`, `CURRENT_AFFAIRS_DAILY`, and active imported Current Affairs bank data intact; do not clear claim history.
