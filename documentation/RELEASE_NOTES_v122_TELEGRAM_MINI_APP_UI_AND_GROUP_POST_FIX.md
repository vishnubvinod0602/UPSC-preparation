# v122 — Telegram Mini App UI and repeatable group timer post

## Mini App UI
- Added a mobile-first visual refresh to the Telegram Mini App while preserving existing DOM IDs, API calls, authentication, timer logic, checklist behavior, schedule loading, and student data.
- Improved hierarchy, hero, timer readouts, cards, action buttons, partner progress, schedule/activity rows, safe-area spacing, small-screen layout, focus/motion behavior.

## Group timer post button
- Every authenticated administrator press of “Post timer buttons to Telegram group” now sends a fresh group panel using Telegram `sendMessage`.
- Webhook registration and Mini App menu button setup are repeated safely on each press.
- The latest posted message reference is saved to Apps Script for later admin panel navigation.
- A failure to save the optional message reference or pin the panel no longer hides the fact that Telegram accepted the group post; the UI reports the warning separately.
- Existing group messages are not deleted. Existing timer state, student records, calendar events, and authentication data are untouched.

## Validation
- `node scripts/validate-build.mjs` passed.
- `node scripts/verify-calendar-sync-lock.mjs` passed.
- `node scripts/verify-calendar-event-manifest.mjs` passed.
- `node --check netlify/functions/telegram-timer-setup.mjs` passed.
- `node --check netlify/functions/telegram-timer.mjs` passed.
- ZIP integrity checked after packaging.
- No live Telegram API or deployed Netlify requests were made; group posting must be verified after deployment with the existing bot permissions and environment variables.
