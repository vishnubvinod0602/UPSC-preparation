# UPSC Study Website v297 — Website Calendar Clear Persistence Fix

## User issue
The old study schedule was removed from the shared Google Calendar, but remained visible in the website calendar.

## Root cause and correction
- Calendar readers previously preferred a non-empty `plan108` payload before checking `calendarScheduleCleared`. A stale plan payload could therefore reappear even when the clear flag was set.
- v297 makes the clear flag authoritative in Google Calendar event generation and both website calendar modes. When `calendarScheduleCleared === true`, stale `plan108` data cannot render or be exported as scheduled events.
- Website clear now saves a timestamped tombstone, removes `plan108`, filters imported JSON/PTS dates, checks the save acknowledgement, refreshes from the backend, and verifies the cleared state after reload.
- The clear action now displays a visible error if persistence or reload verification fails; it does not silently claim success.
- Saving a new plan explicitly sets `calendarScheduleCleared:false`, allowing intentional reactivation.
- Service-worker cache advanced to v297 to prevent old frontend code from remaining cached.

## Preserved data
Syllabus, subject tracker, personal study logs, mock records and manually added important dates are preserved. No personal records or historical progress are deleted.

## Validation
- `npm run build` passed all existing regression tests plus `test-v297-website-calendar-clear.mjs`.
- Static build validation checked 423 project files.
- ZIP integrity verified.
- No live Netlify, Apps Script, Google Sheets, or calendar operations were performed.

## Deployment
Upload the v297 ZIP to Netlify. No Apps Script redeployment is required for this frontend-only fix. After deployment, sign in as Admin, hard-refresh the website, and run **Clear old website schedule** once. Confirm the success message says the website schedule was cleared and verified after reload.
