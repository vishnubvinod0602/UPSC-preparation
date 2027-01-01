# v372 — Dashboard cleanup and server-backed study timer history

- Replaced the main dashboard's study-time metric source: it now reads completed timer sessions from the server-side `StudyTimerSessions` log rather than manual daily-progress minute entries.
- Added a dashboard study-time activity panel showing today, last 7 days, last 30 days and recent completed sessions.
- Added a Study Timer history panel with the same totals and up to 30 recent saved sessions.
- Added authenticated `getTimerHistory` endpoint in Netlify and Apps Script.
- Individual timer sessions are returned only to their owner. Shared timer sessions are visible to both approved students and attributed once to each student's personal summary.
- Existing session persistence, idempotent stop logging, weekly reporting, question banks, encrypted records, passkeys and KDF metadata are preserved.
- Bumped release and service-worker cache to v372.

## Deployment note
Deploy the Netlify project and update the existing Google Apps Script deployment with the included `backend/apps-script/Google_Apps_Script_Backend.gs`. The new history API depends on both components being updated. No live spreadsheet migration or deletion is required; existing `StudyTimerSessions` rows are read in place.
