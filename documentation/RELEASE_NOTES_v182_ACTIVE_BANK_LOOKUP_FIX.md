# UPSC Study Website v182 — Active MCQ bank lookup fix

## Fix
- Student batch retrieval now resolves the published question bank by the stable planner-row identity: plan date + day.
- Editable subject/focus text no longer invalidates an already-published bank for the same planner row.
- Background generation remains independent; student retrieval does not start Gemini generation.

## Verification
- `npm run build` passed all static implementation and regression checks.
- No live Apps Script deployment, Google Sheets read, Telegram authentication, or student browser request was performed as part of this build.

## Deployment
- Deploy the full ZIP to Netlify.
- Replace the Apps Script backend with `project/backend/apps-script/Google_Apps_Script_Backend.gs` and deploy a new Apps Script web-app version.
- Do not clear `GEMINI_MCQ_POOL` or `GEMINI_MCQ_CLAIMS`.
