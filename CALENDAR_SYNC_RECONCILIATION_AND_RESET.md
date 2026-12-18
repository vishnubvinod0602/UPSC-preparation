# Google Calendar reconciliation and reset behavior

## Sync
- The website sends up to 10 events per sequential request.
- Each successful event is marked with a unique sync-session ID in the managed-event registry.
- The finalization request is sent only after all batches have returned success.
- Apps Script verifies every batch index was recorded before deleting anything.
- Finalization removes only stale events created and tracked by this application, from the shared and current student's personal calendars.
- Manually-created, unrelated Google Calendar events are preserved.
- If any batch or finalization fails, the UI reports the failure and does not claim that reconciliation completed.

## Hard record reset
- The confirmed administrator record reset deletes the application's personal calendars and shared 108-day calendar.
- It clears the app's calendar registry and sync-session metadata, while preserving each student's registered Google email.
- The next calendar status check recreates the platform calendars.
- Since the old calendars are deleted and new ones are created, calendar sharing must be re-applied to the new calendar IDs. Student email registrations remain saved.

## Deployment
- `Google_Apps_Script_Backend.gs` is the only canonical Apps Script source.
- `Apps_Script_Storage_Isolation.gs` is intentionally comment-only to avoid duplicate global function declarations.
- Deploy the updated Apps Script web app and Netlify site together.
- Static checks passed; live Google Calendar operations were not tested.
