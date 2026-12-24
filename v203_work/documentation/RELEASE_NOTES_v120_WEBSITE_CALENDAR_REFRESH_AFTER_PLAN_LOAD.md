# v120 — Website calendar reflects the latest saved schedule

## Fix
- The dashboard could render its calendar before the asynchronous master-plan record finished loading.
- `loadMasterPlan()` then replaced `sharedMasterPlan` with the latest saved record but did not repaint the calendar, leaving stale/default schedule entries visible until another render.
- After the master plan is loaded, the website now refreshes both the 108-day plan view and the monthly calendar from the newly loaded shared plan.

## Data safety
- No records, calendar events, student progress, or saved schedules are deleted or rewritten by this fix.
- The existing master-plan loading and validation rules remain in place.

## Validation
- Static build validation and JavaScript syntax checks are run before release.
- Live Netlify/backend/browser verification is not performed by this package build.
