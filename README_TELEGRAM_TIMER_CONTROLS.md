# UPSC Study Timer — Telegram Group Buttons

The timer is controlled from an inline-button panel posted by the bot in the configured Telegram group. Students do not need to type timer commands.

## Button panel

The panel contains separate controls for:

- **My timer** — actions apply only to the approved student who taps the button.
- **Shared timer** — one shared session for both students; the session is stored and logged once.

Each timer has **Start**, **Pause**, **Resume**, **Stop**, and **Status** buttons. After a button is tapped, the bot updates the panel with the timer state and elapsed time.

Only the two IDs in `ALLOWED_TELEGRAM_IDS` and button taps made in `TELEGRAM_GROUP_CHAT_ID` are accepted. Either approved student can control the shared timer. The bot does not disclose private study records.

## Netlify environment variables

The release reuses existing `TELEGRAM_TIMER_BOT_TOKEN`, `TELEGRAM_GROUP_CHAT_ID`, `ALLOWED_TELEGRAM_IDS`, `ADMIN_TELEGRAM_ID`, `APPS_SCRIPT_URL`, `NETLIFY_API_SECRET`, and `SESSION_SECRET`. It also requires:

- `TELEGRAM_WEBHOOK_SECRET`: a random 32–256 character value using only letters, numbers, `_` and `-`. Do not share it in chat.

Do not change the existing bot token or group ID.

## Admin Mode and reset controls

The timer panel includes **Admin Mode**. Only `ADMIN_TELEGRAM_ID` can open it. Admin Mode provides Day Reset, Week Reset, Complete Timer Reset and Record Reset. Every operation first displays its scope and requires a separate **CONFIRM RESET** button; Cancel performs no operation.

See `README_TELEGRAM_ADMIN_RESETS.md` for exact reset scope and deployment instructions. The updated Apps Script backend must be deployed as a new web-app version as well as deploying the Netlify functions. Back up the spreadsheet before testing destructive controls.

## Deployment

1. Copy the updated `Apps_Script_Storage_Isolation.gs` into the existing Apps Script project and deploy a new web-app version. Do not run `setupDatabase()` or change `KDF_SALT`.
2. Deploy the complete `UPSC-preparation` folder to the existing GitHub repository / Netlify site.
3. Confirm the existing Telegram and API environment variables remain configured in Netlify and redeploy.
4. Sign in to the website as the admin, open **Study timer**, and click **Post timer buttons to Telegram group**. This registers the webhook and posts the inline-button panel.
5. Open the Telegram group and test the timer and admin controls. No timer commands are needed.

Telegram privacy mode can remain enabled because the bot receives button callback updates, not ordinary group messages.

## Behaviour and safeguards

- Webhook requests require Telegram's configured secret-token header.
- Only the configured group and the two approved student Telegram IDs are accepted.
- Other group members and other chats are ignored; unauthorised taps receive a denial alert.
- Individual actions are always scoped to the Telegram account that tapped the button; users cannot choose another student's identity.
- Shared timer actions affect the one shared session.
- The bot reports timer state and elapsed time only; it does not disclose private study records.
- The webhook subscribes to `callback_query` updates; the timer command interface is no longer required.
- No encryption keys, passphrases, KDF salt, or existing study records are changed. Phase 2B remains paused.

## Testing checklist

- Admin setup posts the button panel to the configured group.
- Both approved students can use their own individual timer buttons.
- A student cannot control the other student's individual timer.
- Both approved students can control the shared timer.
- Start, pause, resume, stop, and status return the expected state and elapsed time.
- An unapproved group member cannot change timer state.
- A button tap from another chat is rejected.
