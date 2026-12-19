# v55 – Loader synchronization and Subject Tracker heading visibility

## Fixes
- Synchronized the walking character and route-progress animation: both now use the same 7-second linear loop and no longer drift due to different easing/alternate timing.
- Honoured `prefers-reduced-motion` by stopping the moving character and progress animation rather than continuing an independent motion cycle.
- Added a final stylesheet override after the dashboard theme stylesheets to keep Subject Tracker section headings, subject title, KPI headings, labels, and table column headings visible with explicit high-contrast colours.
- Preserved existing Subject Tracker data, columns, calculations, API calls, and authentication flows.

## Validation
- `node scripts/validate-build.mjs` passed (112 project files).
- `node scripts/verify-calendar-sync-lock.mjs` passed.
- No live browser, Telegram, Netlify, or Google Apps Script testing was performed.
