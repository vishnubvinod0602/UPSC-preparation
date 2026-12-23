# Website → Telegram study timer announcements

This patch adds a group announcement when a student starts an individual or shared timer from the website.

## Behaviour
- A genuine `idle` → `running` transition initiated from the website sends one message to the configured Telegram group.
- Individual starts identify the student and label the timer as individual.
- Shared starts identify the student and label it as the shared timer for both students.
- Repeated start clicks while a timer is already running do not send duplicate announcements.
- Pause, resume, stop, timer state checks, and Telegram-command starts do not generate website-start announcements.
- Announcements use `TELEGRAM_TIMER_BOT_TOKEN`, not `TELEGRAM_NOTIFY_BOT_TOKEN`.
- If Telegram delivery fails, the timer remains started; the API response includes a warning and Netlify logs record the failure.

## Deployment
1. Extract this ZIP.
2. In your existing website repository, replace `netlify/functions/api.mjs` with the same file from this ZIP. Keep the rest of your current project files.
3. Commit/push and deploy on Netlify.
4. Ensure the existing Netlify variables `TELEGRAM_TIMER_BOT_TOKEN` and `TELEGRAM_GROUP_CHAT_ID` remain configured. Do not change the notification bot token.
5. No webhook reconnection is needed; this feature sends outbound messages through the already connected timer bot.

## Test
1. Sign in to the website.
2. In the Study Timer section, start your individual timer while it is idle.
3. Confirm that `@Timerupsc_bot` posts an announcement in the Telegram group.
4. Stop the individual timer, then start the shared timer while it is idle and confirm a second announcement.

This patch does not modify Apps Script timer storage, existing encrypted records, passkeys, KDF settings, or the paused Phase 2B migration.
