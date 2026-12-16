# UPSC Study Timer — Telegram Group Controls

This release adds Telegram group commands for the server-controlled individual and shared timers already present in this project.

## Commands

Use the bot-addressed form in the group (Telegram privacy mode can remain enabled):

- `/timer@BOT_USERNAME start me` — start only the sender's individual timer.
- `/timer@BOT_USERNAME pause me`
- `/timer@BOT_USERNAME resume me`
- `/timer@BOT_USERNAME stop me`
- `/timer@BOT_USERNAME status me`
- Replace `me` with `group` to control the one shared timer for both students.
- `/timer@BOT_USERNAME help`

Only the two IDs in `ALLOWED_TELEGRAM_IDS` and messages in `TELEGRAM_GROUP_CHAT_ID` are accepted. Individual actions are scoped to the sender. Either approved student can control the shared timer. The shared session is stored once and logged once; its duration is later attributable to both students but counted once in combined totals.

## Netlify environment variables

The release reuses existing `TELEGRAM_TIMER_BOT_TOKEN`, `TELEGRAM_GROUP_CHAT_ID`, `ALLOWED_TELEGRAM_IDS`, `ADMIN_TELEGRAM_ID`, `APPS_SCRIPT_URL`, `NETLIFY_API_SECRET`, and `SESSION_SECRET`. Add one new variable:

- `TELEGRAM_WEBHOOK_SECRET`: generate a random 32–256 character value using only letters, numbers, `_` and `-`. Do not share it in chat.

Do not change the existing bot token or group ID.

## Deployment

1. Deploy the included `Apps_Script_Storage_Isolation.gs` as a new version of the existing Apps Script Web App. Do not run `setupDatabase()`. This script retains the server-controlled timer state and `StudyTimerSessions` log.
2. Deploy the complete `UPSC-preparation` folder to the existing GitHub repository / Netlify site.
3. Add `TELEGRAM_WEBHOOK_SECRET` in Netlify environment variables and redeploy.
4. Sign in to the website as the admin, open Study timer, and click **Connect timer commands to Telegram group**. This securely calls Telegram `setWebhook` using the existing bot token; no token is displayed.
5. The website displays the bot username. In the Telegram group send `/timer@BOT_USERNAME help`.

Do not disable Telegram privacy mode. Commands are explicitly addressed to the bot. If Telegram does not deliver commands, check that the bot is a member of the configured group and that the configured group chat ID matches the actual group.

## Behaviour and safeguards

- Webhook requests require Telegram's configured secret-token header.
- Only the configured group and the two approved student Telegram IDs are accepted.
- Other group members and other chats are ignored.
- The webhook does not accept arbitrary timer owners from message text.
- The bot replies with timer status and elapsed time only; it does not disclose private study records.
- No encryption keys, passphrases, PRF output, or existing study records are changed. Phase 2B remains paused.


## Diagnostic logging in this build

This build logs the incoming Telegram chat ID, chat type, sender ID, and whether the configured group ID matches, in private Netlify function logs. It does not log message text, bot tokens, webhook secrets, or study records. Use these logs to verify `TELEGRAM_GROUP_CHAT_ID` and `ALLOWED_TELEGRAM_IDS`.
