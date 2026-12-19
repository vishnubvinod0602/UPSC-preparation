# v92 — Startup JavaScript repair

## Root cause
The v91 schedule edit introduced extra curly braces at several boundaries in the inline 108-day schedule array. This made the main application script invalid JavaScript, preventing the website from initializing.

## Fix
- Repaired the 108-day schedule array boundaries.
- Parsed and verified all 108 schedule entries (28 December 2026 through 14 April 2027).
- Preserved the Integrated GS/CSAT start restriction and Fortune comprehensive-test exceptions.
- Bumped the service-worker cache version to v92 to prevent stale cached application assets.

## Validation
- All four inline JavaScript blocks pass `node --check`.
- The 108-day schedule parses as valid JSON with 108 entries.
- `npm run build` passes static project validation and calendar sync-lock checks.
- No live Netlify or Google Apps Script operations were performed.
