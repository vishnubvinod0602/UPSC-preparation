# v109 — Calendar sync progress in the loading screen

- Added a dedicated Google Calendar sync tracker inside the existing loading overlay.
- The tracker is explicitly hidden by default and is activated only when `syncGoogleCalendar` starts.
- Shows overall progress, the current 108-day plan day/date (or checkpoint group), batch progress, verification percentage, and safe-cleanup stage.
- Uses separate progress ranges for event submission, verification, and final cleanup so the displayed percentage advances through the whole workflow.
- Hides the tracker in the sync `finally` path on success or failure. The normal loading screen and other loading scenarios retain their existing behavior.
- No changes to calendar event data, IDs, sync receipts, registry rows, or deletion safeguards.

Validation: static project validation, calendar sync lock protocol checks, exact event manifest checks, Netlify API syntax, and Apps Script syntax passed. No live Netlify, Apps Script, browser, or Google Calendar test was performed.
