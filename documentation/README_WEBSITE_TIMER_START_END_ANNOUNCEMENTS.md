# Website → Telegram study timer start/end announcements

This release announces genuine timer starts and stops initiated from the website in the configured Telegram group.

## Group messages

When a website timer starts, the group receives the student's name, whether the timer is individual or shared, and the start time in IST.

When a website timer ends (Stop), the group receives who ended it, whether it was the individual or shared timer, the elapsed duration, and the end time in IST.

## Behaviour and safeguards
- Announces only real `idle → running` and `running/paused → idle` transitions.
- Repeated start/stop clicks do not create duplicate announcements.
- Pause, resume, status checks, and Telegram-command starts/stops do not generate website-action announcements.
- Uses `TELEGRAM_TIMER_BOT_TOKEN` and `TELEGRAM_GROUP_CHAT_ID`; it does not use or alter the notification bot.
- If Telegram delivery fails, the timer state change still succeeds; the API response contains a warning and Netlify logs record the delivery failure.
- This changes only `netlify/functions/api.mjs`. It does not change Apps Script timer storage, encrypted records, passkeys, KDF settings, or the paused Phase 2B migration.

## Deployment
1. Extract this ZIP.
2. In your existing website repository, replace only `netlify/functions/api.mjs` with the file from this ZIP.
3. Commit/push and deploy on Netlify.
4. Keep the existing `TELEGRAM_TIMER_BOT_TOKEN` and `TELEGRAM_GROUP_CHAT_ID` environment variables unchanged. Do not change `TELEGRAM_NOTIFY_BOT_TOKEN`.
5. No webhook reconnection is needed; announcements are outbound messages sent by the already-connected timer bot.

## Test
1. Start an idle individual timer from the website and confirm a group start announcement naming the student and individual timer.
2. Stop that individual timer and confirm a group end announcement naming who ended it and identifying the individual timer.
3. Repeat with the shared group timer; both announcements should identify the shared group timer.
