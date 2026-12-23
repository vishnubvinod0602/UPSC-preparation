# v114 — Login Bot owns website error and calendar alerts

- Operational website errors and Google Calendar sync lifecycle alerts now send through `TELEGRAM_LOGIN_BOT_TOKEN`, not `TELEGRAM_NOTIFY_BOT_TOKEN`.
- Telegram OIDC login-start failures, OIDC callback failures, and passkey login API failures are also reported through the Login Bot.
- The notification bot remains responsible for its existing scheduled reminders and notification workflows. The timer bot remains responsible for timer controls and timer announcements.
- Added `TELEGRAM_LOGIN_BOT_TOKEN` to `.env.example` and the API health configuration check. Set it to the token belonging to the existing Login Bot; do not reuse the timer or notification bot token.
- Alerts are best-effort with short timeouts. Alert delivery failure does not interrupt login or website operation. Error text is bounded and common secret patterns are redacted.
- Corrected the loader brand spelling from `LABASNA` to `LBSNAA`.

## Telegram group permissions
The Login Bot must be a member of the target group and permitted to send messages. Administrator status is not inherently required merely to send a message, but if the group restricts ordinary members, grant the bot administrator status with **Post messages** permission. “Has no access to messages” is Telegram's privacy/read-access status and does not alone prove that sending is blocked. No need to grant read-all-message access for outbound alerts.

## Deployment
Add `TELEGRAM_LOGIN_BOT_TOKEN` in Netlify environment variables using the Login Bot token from BotFather. Preserve `TELEGRAM_NOTIFY_BOT_TOKEN`, `TELEGRAM_TIMER_BOT_TOKEN`, `TELEGRAM_GROUP_CHAT_ID`, all OIDC credentials, Apps Script secrets, student data and calendar state. Deploy the full frontend and Netlify Functions together.

## Validation boundary
Static syntax, build validation, calendar protocol checks and ZIP integrity are required. Live Telegram delivery must be tested in the actual group after deployment; no live credentials are available in this build environment.
