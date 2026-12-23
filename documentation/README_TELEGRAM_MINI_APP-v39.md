# Telegram Study Mini App — v39

The Telegram timer/checklist interaction layer is now a Telegram Mini App. The group remains the shared accountability space; scheduled reminders continue to be sent as separate ordinary group messages.

## Student experience

- The reusable group study panel opens the Mini App through the bot's `startapp` deep link.
- The bot's private-chat menu button opens the hosted Mini App directly.
- The Mini App verifies Telegram `initData` server-side using the Telegram Web App HMAC procedure and the timer bot token. The client never chooses a student ID.
- Only the two IDs in `ALLOWED_TELEGRAM_IDS` can sign in.
- A short-lived (12-hour) HttpOnly, Secure, SameSite=None session cookie is issued after successful verification. The signed session is compatible with the existing API session verifier.
- The app provides personal and shared timers, the daily checklist, and a read-only progress comparison for both students. Each student can update only their own checklist; both can see both students' completion totals.
- Timer start/end group announcements use the configured student display names.
- Old timer/checklist callback buttons are acknowledged with a migration message and no longer mutate state. The admin reset callback panel remains available.

## Group reminders

`telegram-schedule` continues to send each enabled reminder as its own group message: daily checklist reminder, newspaper reminder, CSAT reminder, revision reminder, and mock reminder. The daily checklist reminder contains a link to open the Mini App; the checklist itself is no longer posted as interactive inline buttons. The reminder sender remains `TELEGRAM_NOTIFY_BOT_TOKEN`; the Mini App deep link is resolved using `TELEGRAM_TIMER_BOT_TOKEN`.

## Required setup

1. Deploy the full v39 project to Netlify.
2. In BotFather, configure the timer bot's Main Mini App and set its HTTPS URL to `https://YOUR-SITE/telegram-mini-app.html`. The bot's short name / Main Mini App must be configured for `https://t.me/BOT_USERNAME?startapp=study` links to open the Mini App.
3. Keep `TELEGRAM_TIMER_BOT_TOKEN`, `TELEGRAM_NOTIFY_BOT_TOKEN`, `TELEGRAM_GROUP_CHAT_ID`, `ALLOWED_TELEGRAM_IDS`, `ADMIN_TELEGRAM_ID`, `TELEGRAM_WEBHOOK_SECRET`, `SESSION_SECRET`, `APPS_SCRIPT_URL`, and `NETLIFY_API_SECRET` configured.
4. Optional: set `TELEGRAM_STUDENT_1_NAME` and `TELEGRAM_STUDENT_2_NAME`. Their order must match `ALLOWED_TELEGRAM_IDS`.
5. Sign in to the website as the administrator and use **Study Timer → Post timer buttons to Telegram group** once. This registers the webhook, sets the private-chat menu button, and updates the reusable group panel with the Mini App link.
6. Ensure each student has opened the bot's private chat at least once if they want to use the bot's private menu button. Group deep links require the Main Mini App configured in BotFather.

## Backend deployment

No Apps Script changes are required for the Mini App itself. Existing Apps Script timer and checklist actions are reused through the authenticated Netlify API. Do not change `KDF_SALT`, spreadsheet ID, `NETLIFY_API_SECRET`, or run `setupDatabase()`.

## Security and limitations

- Telegram `initData` is verified on the server; client-provided user IDs are ignored.
- The app exposes only checklist completion IDs and timer state through the existing authenticated API; it does not expose encrypted learning records to the partner summary.
- The session cookie is scoped to the same HTTPS Netlify origin as the Mini App and API.
- A Telegram account must be one of the two approved student IDs.
- The shared timer remains a single shared session and is counted once.
- Static validation does not prove Telegram's live Web App configuration, cookie behavior inside every Telegram client, webhook delivery, or Google Sheets writes. Verify these after deployment.
