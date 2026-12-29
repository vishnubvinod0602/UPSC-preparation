# UPSC Study Website v284 — Daily MCQ Display and Gemini-Only Planner Days

## Changes
- Fixed the imported Current Affairs quiz layout: question text is forced visible, question cards use the available width, and radio options are aligned in readable full-width rows. Radio controls have explicit sizing and stable flex positioning to avoid the prior left/right split layout.
- On a planner date with a GS subject, Daily Concept MCQ now retrieves only the 10-question Gemini-generated planner GS batch. The API does not request, claim, or require Current Affairs questions for that date.
- Current Affairs remains a separate imported-bank practice flow on planner dates without GS, and on dates without a planner entry. CSAT remains in its dedicated workspace and is not retrieved by Daily Concept MCQ.
- Any-date selection, no-repeat claims, student history, Error Lab, authentication, dashboards and existing admin workflows are preserved.
- Advanced the service-worker cache to v284.

## Validation
- `npm run build` passed, including static implementation validation and the complete regression suite.
- No live external service requests were made; this is source/build validation only.

## Deployment
1. Replace the repository contents with this v284 source and deploy Netlify.
2. Update the existing Google Apps Script Web App deployment to a new version only if Apps Script source changed. This release changes the Netlify API and frontend only; Apps Script source is unchanged, so an Apps Script redeployment is not required for these changes.
3. After deployment, hard-refresh the site or clear the site's cached app data if the old layout persists. The v284 service-worker cache is versioned to refresh the shell.
