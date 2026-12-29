# UPSC Study Website v272 — Student routing correction

## Fix
- Corrected the Daily GS MCQ button on CSAT planner days. It no longer launches the CSAT challenge.
- Both CSAT and non-CSAT planner dates now enter the same authenticated `getDailyConceptMcqBatch` endpoint.
- The server resolves the authoritative planner row and selects the administrator-published Current Affairs JSON bank on CSAT days; it selects the planner-specific Gemini GS bank on non-CSAT days.
- The student UI now identifies Current Affairs GS source and explicitly reports that Gemini fallback is disabled when the admin bank is unavailable.
- Updated daily MCQ button labels and explanatory copy to distinguish GS Current Affairs from CSAT practice.
- The separate CSAT challenge flow remains unchanged: Gemini full 40-question CSAT bank on CSAT planner days and Gemini 4-question mini-bank on non-CSAT days.

## Verification
- `npm run build` includes the full existing regression suite and the new v272 student-routing regression.
- Build and regression results are recorded in the release handoff.
- No live Netlify deployment, Apps Script execution, spreadsheet writes, scheduled cron run or Gemini provider call was performed.

## Deployment
1. Deploy the full ZIP to Netlify.
2. No Apps Script change is required for this frontend-only correction; retain the v271 Apps Script deployment and existing `APPS_SCRIPT_URL`.
3. Confirm one CSAT planner day and one non-CSAT planner day with student accounts after deployment.
