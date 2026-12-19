# v90 — Google Calendar registration deadlock fix

## Root cause found
`googleCalendarSetEmail_()` acquired the Apps Script global `ScriptLock` using `withCalendarLock_()`, then called `googleCalendarGetOrCreateShared_()`, which attempted to acquire the same non-reentrant ScriptLock again. This nested lock acquisition could time out, preventing calendar email registration/setup and leaving the Calendar sync flow unusable.

## Fix
- `googleCalendarGetOrCreateShared_()` now runs before the registration critical section.
- Email uniqueness validation and student calendar registration remain protected by the ScriptLock.
- Personal calendar creation and student registration remain in the same protected section.
- Existing event batching, sequential batch checks, owner-bound sync lock and final cleanup remain unchanged.

## Validation
- `npm run build` passed.
- Apps Script and JavaScript syntax validation passed.
- Calendar sync lock protocol static checks passed.
- No live Apps Script / Google Calendar requests were run.

## Required deployment
This fix changes `Google_Apps_Script_Backend.gs`. Paste the updated file into the Apps Script project, save, deploy a **new version** of the Web App, and ensure the Netlify `APPS_SCRIPT_URL` points to that deployment. Then test saving the Google email and run Sync Now.
