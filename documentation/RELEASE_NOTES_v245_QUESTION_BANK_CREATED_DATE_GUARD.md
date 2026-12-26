# v245 — Daily question-bank created-date guard

- `getGeminiMcqPool` now reports a bank as full only when the rows for the exact requested pool key were created on the requested IST revision date.
- A complete bank whose newest creation date belongs to an earlier day no longer blocks today's generation.
- `saveGeminiMcqPool` removes stale rows under the same exact pool key before validating the expected current-day row count and saving the new 40-question bank. Historical question stems remain included in the duplicate check.
- The scheduler continues to stop generation only when the current-date pool returns 40 validated questions; the existing 40-question mix and notification/read-back guards remain in place.
- Added a regression test for stale-date bank handling and advanced the service-worker cache to v245.

## Deployment note

Deploy the Netlify site and update the Google Apps Script Web App with the included `backend/apps-script/Google_Apps_Script_Backend.gs`. Keep existing script properties and spreadsheet IDs unchanged. Deploy the Apps Script as a new version of the existing Web App and retain its existing access configuration. Local regression tests do not verify live Google Sheets or Netlify configuration.
