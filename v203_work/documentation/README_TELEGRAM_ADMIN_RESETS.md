# Telegram Timer Buttons and Admin Reset Controls

## Telegram group controls
- Personal timer: Start, Pause, Resume, Stop, Status
- Shared timer: Start, Pause, Resume, Stop, Status
- Admin Mode is available from the timer panel. Only `ADMIN_TELEGRAM_ID` can open and use it.

## Admin reset controls
Every reset is a two-step action: choose a reset, review its scope, then press **CONFIRM RESET**. The backend issues a confirmation token bound to the admin and selected scope; it expires after five minutes and can be used once. Cancel or Back invalidates the pending token.

- **Day Reset**: deletes timer sessions whose start date is today in Asia/Kolkata and clears active timer state started today.
- **Week Reset**: deletes timer sessions whose start date falls in the current Monday–Sunday week in Asia/Kolkata and clears active timer state started in that week.
- **Complete Timer Reset**: deletes all saved timer sessions and clears all active timer states.
- **Record Reset (ALL DATA)**: deletes all encrypted student/shared learning records (including MRI, mock, revision, PYQ, notes and syllabus progress), timer sessions, weekly report snapshots and sent-notification history. It preserves student login identities, passkey credentials, passphrases, `KDF_SALT`, administrator access and app schedule/configuration.

## Deployment steps
1. Deploy the Netlify site and functions from this package.
2. Copy the updated `Apps_Script_Storage_Isolation.gs` into the existing Google Apps Script project. Do **not** run `setupDatabase()` and do not change `KDF_SALT`.
3. Deploy a new version of the Apps Script web app using the existing deployment settings. Update `APPS_SCRIPT_URL` only if the deployment URL changes.
4. Confirm `ADMIN_TELEGRAM_ID`, `ALLOWED_TELEGRAM_IDS`, `TELEGRAM_GROUP_CHAT_ID`, bot token, webhook secret and API secret are configured correctly in Netlify.
5. As admin, post the timer button panel again from the website.
6. Test each reset first with no valuable data or in a backed-up test copy. Confirm the cancel path does not alter data.

## Important
- Reset operations are destructive and cannot be undone from the bot. Back up the spreadsheet before production use.
- Record Reset preserves login/authentication infrastructure intentionally. It clears encrypted records and learning/report history, not login accounts or encryption configuration.
- Day/Week reset uses session start date, not overlap duration. A session started before the selected period is not partially split. Week boundaries are calculated using the Asia/Kolkata timezone explicitly, independent of the Apps Script project timezone.
