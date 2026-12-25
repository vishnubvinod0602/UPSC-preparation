# Performance and UI cleanup release

This release is a conservative cleanup of the existing UPSC Preparation Studio. It preserves existing app modules, records, authentication flows, passkey/PRF handling, recovery, administrator controls, calendar sync, timers, MRI, and encrypted storage.

## Changes

- QR rendering library is now loaded only when a recovery QR is actually requested; it no longer delays initial page loading.
- Google Calendar shared-lock status polling now runs once per minute only while the page is visible, skips overlapping requests, and refreshes when the tab becomes visible again. The backend lock lease and calendar sync protocol are unchanged.
- Versioned local vendor assets receive long-lived browser caching; app shell cache version is bumped so clients refresh the updated shell.
- Camera permission is enabled for the app's own origin because the existing administrator QR scanner uses `getUserMedia`; microphone and geolocation remain disabled.
- Static calendar-lock verification was updated to check the new throttled polling behavior.

## Validation

Static JavaScript and Apps Script syntax checks, project validation, calendar sync lock protocol checks, and ZIP integrity checks are run for this release. No live login, browser, Apps Script, Google Calendar, Telegram, or device testing is claimed.
