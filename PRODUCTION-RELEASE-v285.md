# UPSC Study Website v285 — Planner-day Current Affairs exclusion

## What changed

- Daily Concept MCQ no longer requests, claims, checks, or displays imported Current Affairs on **any date that has a planner entry**.
- Non-CSAT planner days use only the published Gemini-generated planner GS bank (10 questions per student batch; the shared 40-question bank and existing difficulty distribution remain unchanged).
- CSAT planner days do not show CSAT or imported Current Affairs inside Daily Concept MCQ. CSAT remains available only in the dedicated CSAT workspace.
- Dates without a planner entry continue to use the separate imported Current Affairs daily practice flow.
- The frontend independently guards against displaying a Current Affairs payload on a planner date, even if a stale or misconfigured API response includes one.
- Existing Current Affairs claim history is not cleared or modified.

## Validation

- `npm run build` passed, including the full regression suite.
- Added/updated routing assertions for all planner dates, including CSAT planner dates.
- No live Netlify or Apps Script deployment was performed.

## Deployment

This release changes the Netlify API and frontend only. Deploy the v285 repository to Netlify. No Apps Script redeployment is required for this routing change.

After deployment, hard-refresh the site. On a non-CSAT planner day, Daily Concept MCQ should show only Gemini planner GS. On a CSAT planner day, it should direct students to the separate CSAT workspace and show no Current Affairs questions. On a date without a planner entry, the imported Current Affairs practice remains available.
