# v247 Daily MCQ Context Compatibility Fix

## What changed
- Apps Script validates the shared MCQ context before the empty-sheet return, so the same validation path is used whether the bank is empty or populated.
- `day: 0` is accepted only for an explicit `Current Affairs` subject/focus fallback. Planner days 1–108 remain valid.
- The GS and CSAT schedulers both construct the same same-day fallback context and do not request the next upcoming planner row.
- Existing pool-key version remains `difficulty-bank-v4` to preserve compatibility with the v246 bank identity.

## Required deployment
This is a coordinated Netlify + Apps Script change. Deploy the complete `v239` directory to the existing Netlify site, then update the existing Apps Script project with `backend/apps-script/Google_Apps_Script_Backend.gs` and deploy a **new Web App version**. Keep the existing Web App URL, spreadsheet ID, `NETLIFY_API_SECRET`, Gemini key, Telegram settings, and access policy unchanged.

## Verification
Run `npm run build` before deployment. The tests are static/local regression checks. They do not prove which Apps Script version is currently deployed and do not make live Gemini, Netlify, Telegram, or Sheets requests.

## Post-deployment check
Trigger one scheduler run and confirm the `read shared question bank` stage no longer returns `Valid study-plan context is required`. For an unplanned date, the log should say `current_affairs_fallback` and use that same IST date. If the exact old error persists, the active Web App deployment was not updated or Netlify is still configured with a different Apps Script URL.
