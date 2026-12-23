# Telegram Daily Checklist — Student Records and Consistency

## What changed

- The daily reminder now sends two separate checklist messages into the shared group: one owned by each approved student.
- Each button tap is authenticated using the existing Telegram webhook, group ID, and two-student allow-list.
- Completion is saved under the Telegram user ID and date in the `TelegramChecklistProgress` Google Sheet tab. Student 1 and Student 2 have independent completion rows; a tap by one student never changes the other student's state.
- Tapping an item again unchecks it. Repeated taps update the same student/date/task row instead of creating duplicate completions.
- Each checklist message is named for its owner and shows only that student's completion state. Both students can see both checklists and motivate one another. Only the owner can operate the buttons on their own checklist; the other student can view and encourage.
- The dashboard's 7-day and 28-day consistency counts now use the union of (a) distinct dates with personal daily progress logs and (b) dates with at least one completed Telegram checklist task. A date is counted once even if both sources were used. Timer usage alone does not count.
- Weekly report study-day counts use the same union.
- The existing 108-day plan is read-only from the checklist; no plan rows or dates are changed.
- Admin record reset also clears checklist progress rows.

## Storage note

The checklist sheet stores only Telegram user ID, date, numeric task ID, completion flag, and update timestamp. It does not store notes, answers, or study content. Access through the website API is scoped to the authenticated student. This is a separate minimal progress sheet rather than an encrypted `EncryptedRecords` payload because Telegram callback processing does not have access to the student's browser-held encryption key.

## Deployment

1. Update the existing Google Apps Script project with the complete `Google_Apps_Script_Backend.gs` from this release and deploy a **new web-app version**. Do not change `KDF_SALT`, spreadsheet ID, or `NETLIFY_API_SECRET`; do not run `setupDatabase()`.
2. Deploy the complete project folder to Netlify.
3. Keep the existing `TELEGRAM_TIMER_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `TELEGRAM_GROUP_CHAT_ID`, `ALLOWED_TELEGRAM_IDS`, `ADMIN_TELEGRAM_ID`, and notification/API environment variables unchanged. Student display names are editable from Mini App Settings and do not require environment variables.
4. The interactive daily checklist is sent by the timer-control bot because its webhook already receives callback queries. Ensure its webhook is still registered to `/.netlify/functions/telegram-timer` with the existing secret-token header and `callback_query` updates enabled. Use the website's existing Study Timer → Post timer buttons action if webhook registration needs refreshing.
5. Confirm that two distinct named checklist messages appear in the group. Tap each message only from its owner account; the other student should be able to see the progress but not change it. Sign in as each student, open Analytics → Consistency & Backlog Monitor, and refresh after completing at least one checklist item.

## Validation

Failed reminder claims can be reclaimed after two minutes, and reminders remain eligible after their scheduled time until successfully delivered. The release validates real calendar dates and task IDs against the checklist for that date. Weekly reports display a warning if checklist history cannot be loaded. The release build runs static JavaScript/Apps Script syntax, API mapping, and calendar-lock checks. No live Telegram, Netlify, Apps Script, or Google Sheets request is performed by the build.
