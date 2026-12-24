# v54 — Signed-in display-name identity fix

## Fixed
- The signed-in account banner no longer combines the generic authentication role placeholder (for example, `Student 1`) with the same role label, producing `Student 1 · Student 1`.
- After authentication, the dashboard retrieves the display name from the authenticated student's profile and uses it in the signed-in identity banner.
- If a custom name exists, the banner shows `Custom Name · Student 1` (or the corresponding student role). If no custom name exists, it shows only the role label.
- Saving a display name updates the signed-in identity immediately and caches the greeting under the authenticated account ID.
- The profile lookup is performed only after authentication; no private profile data is exposed on the pre-login screen.

## Validation
- `node scripts/validate-build.mjs` — passed; 111 project files checked.
- `node scripts/verify-calendar-sync-lock.mjs` — passed.
- No live Netlify, Telegram, browser, or Google Apps Script calls were made.
