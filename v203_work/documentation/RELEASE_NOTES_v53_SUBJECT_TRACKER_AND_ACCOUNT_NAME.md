# v53 — Subject Tracker and account-specific display name fixes

## Changes
- Replaced the single browser-wide display-name cache with a per-account map keyed by the authenticated student ID.
- On successful authentication, the login greeting is switched to the matching account's cached name or cleared. This prevents the previous student's name from being carried into another student's session.
- Saving/loading the profile stores the display name under the authenticated account; no credentials, passkeys, encryption keys, or study records are cached for the greeting.
- Kept the login greeting neutral when there is no cached name for the last authenticated account. The private profile is not fetched before authentication.
- Made the Subject Tracker table region keyboard-focusable and screen-reader-labelled, enabled touch momentum/contained horizontal scrolling, added a visible mobile scrolling hint, and strengthened focus indication.
- Preserved all tracker columns, encrypted record storage, per-student ownership, and existing authentication/passkey/session behaviour.

## Validation
- `node scripts/validate-build.mjs` — passed; 110 project files checked.
- `node scripts/verify-calendar-sync-lock.mjs` — passed.
- Static validation only. No live Netlify, Telegram, Google Apps Script, or browser/device tests were performed.
