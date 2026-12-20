# v115 — Login Bot alert reliability fixes

## Corrections
- Public/login-page client errors can now be reported before a student session exists. Only generic `error` reports are accepted anonymously; Calendar lifecycle alerts still require an authenticated session.
- Anonymous client-error reporting is rate-limited per source IP to reduce group spam.
- Telegram authorization-denied and invalid-state callback failures now notify the Login Bot instead of being silently suppressed.
- Unexpected authenticated API/server failures are routed to the Login Bot with action and request ID. Expected authorization/session rejections and operational-alert endpoint failures are excluded to avoid noise and recursive alerts.
- Existing three-bot separation remains: Login Bot for login/site/calendar alerts, notification bot for scheduled notifications, timer bot for timer announcements.

## Validation
- `node scripts/validate-build.mjs`
- `node scripts/verify-calendar-sync-lock.mjs`
- `node scripts/verify-calendar-event-manifest.mjs`
- `node --check netlify/functions/api.mjs`
- `node --check netlify/functions/auth-callback.mjs`

No live Telegram delivery test was performed.
