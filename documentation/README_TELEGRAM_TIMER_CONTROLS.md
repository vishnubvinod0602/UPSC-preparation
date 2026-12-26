# UPSC Study Timer — Telegram Group Buttons

The timer is controlled from an inline-button panel posted by the bot in the configured Telegram group. Students do not need to type timer commands. The same webhook also handles the interactive daily study checklist; see `README_TELEGRAM_DAILY_CHECKLIST_PERSISTENCE.md`.

## Button panel

The panel contains separate controls for:

- **My timer** — actions apply only to the approved student who taps the button.
- **Shared timer** — one shared session for both students; the session is stored and logged once.

Each timer has **Start**, **Pause**, **Resume**, **Stop**, and **Status** buttons. After a button is tapped, the bot updates the panel with the timer state and elapsed time. Individual timer updates identify the student who performed the action; shared timer updates remain labelled as shared.

Only the two IDs in `ALLOWED_TELEGRAM_IDS` and button taps made in `TELEGRAM_GROUP_CHAT_ID` are accepted. Either approved student can control the shared timer. The bot does not disclose private study records.

## Netlify environment variables

The release reuses existing `TELEGRAM_TIMER_BOT_TOKEN`, `TELEGRAM_GROUP_CHAT_ID`, `ALLOWED_TELEGRAM_IDS`, `ADMIN_TELEGRAM_ID`, `APPS_SCRIPT_URL`, `NETLIFY_API_SECRET`, and `SESSION_SECRET`. It also requires:

- `TELEGRAM_WEBHOOK_SECRET`: a random 32–256 character value using only letters, numbers, `_` and `-`. Do not share it in chat.

Do not change the existing bot token or group ID.

## Admin Mode and reset controls

The timer panel includes **Admin Mode**. Only `ADMIN_TELEGRAM_ID` can open it. Admin Mode provides Day Reset, Week Reset, Complete Timer Reset and Record Reset. Every operation first displays its scope and requires a separate **CONFIRM RESET** button; Cancel performs no operation.

See `README_TELEGRAM_ADMIN_RESETS.md` for exact reset scope and deployment instructions. The updated Apps Script backend must be deployed as a new web-app version as well as deploying the Netlify functions. Back up the spreadsheet before testing destructive controls.

## Deployment

1. Replace the canonical Apps Script source in the existing Apps Script project with `backend/apps-script/Google_Apps_Script_Backend.gs` from this release and deploy a new web-app version. `backend/apps-script/Apps_Script_Storage_Isolation.gs` is only a compatibility/placeholder file; do not use it as the backend. Do not run `setupDatabase()` or change `KDF_SALT`.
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

## v39 migration

Timer and daily-checklist interactions have moved from Telegram inline callbacks into `public/telegram-mini-app.html`. Use the Mini App for personal/shared timers and checklist completion. Old timer/checklist buttons are now rejected with a migration notice. The admin reset callback controls remain. Scheduled reminders continue as separate ordinary group messages, with the daily reminder linking to the Mini App. See `README_TELEGRAM_MINI_APP-v39.md` for BotFather and deployment setup.


## v40 reliability fixes

The Mini App daily-plan route and checklist toggle argument contract are corrected. Timer transition metadata is now generated atomically under the Apps Script timer lock; announcements are sent only when the underlying timer actually changes. The Mini App includes retry and authoritative refresh behavior. See `README_TELEGRAM_MINI_APP-v40.md`.


## v42 group Mini App entry point
The timer bot setup posts or updates a reusable group message with a Telegram Mini App deep-link button and attempts to pin it. Grant the bot pin-message permission in the group and rerun the admin setup action if the pin attempt reports a warning.
