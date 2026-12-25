# v228 — CSAT runtime routing and dashboard density fix

## CSAT generation/retrieval fix
- Fixed standalone CSAT practice on non-CSAT (GS) planner days. The previous browser flow only resolved a selected planner row when it was a CSAT day, and always expected 10 questions by default. The server correctly returned the 4-question mini follow-up on GS days, so the browser rejected the valid response.
- The standalone CSAT workspace now resolves any selected planner row, or defaults to today's published planner date. The API can resolve the authoritative planner day from the date when the browser has no selected day.
- The API returns `miniMode` and `bankMode` on both ready and pending responses. The browser now trusts this server-derived mode, so the correct 4-question/10-minute or 10-question/30-minute set is rendered.
- Updated CSAT practice copy to match the actual planner-specific category mix and clarified that the student button retrieves a pre-generated shared bank; Gemini generation remains in the background scheduler.
- Attempt-saving status now uses the actual set size rather than hard-coded `/10`.
- Existing full 40-question CSAT bank, four balanced 10-question sets, historical duplicate checks, category distribution, and GS-day 4-question follow-up remain unchanged.

## Dashboard spacing
- Reduced oversized minimum heights and padding on dashboard cards and grids.
- Removed the dashboard pane's unnecessary viewport-height minimum so short dashboards no longer leave a large artificial blank region.
- Kept responsive desktop/mobile grid behavior and navigation structure.

## Validation
- Added a regression test for CSAT full/mini mode routing and date-only planner lookup.
- Full `npm run build` and regression suite passed locally.
- No live Netlify, Apps Script, or Gemini calls were performed during this build.
