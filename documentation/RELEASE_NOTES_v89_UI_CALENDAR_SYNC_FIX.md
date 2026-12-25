# v89 — Dashboard pane visibility and Google Calendar sync-lock repair

## UI repair
- Fixed a CSS specificity issue where `#tab-dashboard` was forced to `display:block!important` even when the navigation code added `.hidden`.
- Dashboard visibility is now conditional on the dashboard pane not having `.hidden`.
- Added explicit authenticated workspace pane visibility rules so hidden panes cannot paint over the selected section or intercept pointer input.

## Google Calendar sync
- The Sync Now button is re-enabled from the latest server lock status after a completed sync; it no longer inherits its previous disabled state.
- The client refreshes the authoritative lock status after sync and computes the button state from connectivity + lock ownership.
- Status messaging now clearly reports when no active sync lock exists.
- The Settings view refreshes the current user's lock ownership and stop permission when opened.
- Stopping an owned lock refreshes both the lock control and calendar status.

## Lock protocol
- Existing server-side script lock, owner/session validation, 15-minute renewable lease, sequential batch validation and owner-only cancellation are preserved.
- A student cannot stop another student's active lock.
- Failed batch sessions continue to abort without stale-event cleanup.

## Validation
- Four inline JavaScript blocks pass Node syntax checks.
- `npm run build` passes static implementation validation and calendar sync-lock protocol checks.
- No live Google Calendar, Apps Script, or account operations were performed. Deploy the updated Apps Script backend only if backend source has changed; this release changes frontend UI/lock handling and service-worker cache version.
