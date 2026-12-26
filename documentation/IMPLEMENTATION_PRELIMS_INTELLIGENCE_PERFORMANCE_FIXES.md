# Prelims Intelligence – validation and load-time corrections

## Correctness fixes
- Syllabus completion is now based on explicit supported completion statuses. `Incomplete`, `Not completed`, `Not started`, and `Learning` are not counted as completed.
- Blank, non-numeric, negative, and above-200 exam scores are excluded from readiness, stability, mock-topic correlation, dashboard schedule completion, CSAT risk, MRI score trend, and score averages.
- Zero remains a valid score; it is not confused with a blank value.
- The readiness card reports the number of GS mock scores actually used (up to three) and separately reports the number of valid scores logged.
- Empty score history is displayed as unavailable rather than a misleading zero average.
- Group statistics calculate averages only from valid scored records.

## Load-time optimisation
- Analytics and intelligence panels are no longer fully calculated during the initial signed-in dashboard render.
- The analytics view is rendered on first visit and marked dirty when the main record-render cycle runs; it is refreshed the next time the user opens Insights.
- Existing analytics sections and data sources remain available; this changes when they are calculated, not what is stored.
- Service-worker shell cache version incremented to v13 so updated static assets replace the previous shell cache.

## Validation performed
- `npm run build` passed: static implementation validation, JavaScript/Apps Script syntax, environment template, frontend API mappings, and calendar sync lock protocol checks.
- Targeted validation checks passed for completion-status handling and exam-score boundaries (0–200 inclusive; blank/invalid/out-of-range rejected).
- No live Netlify, Apps Script, Google Sheets, Telegram, browser rendering, or device tests were performed.
