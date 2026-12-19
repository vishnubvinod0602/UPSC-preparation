# Telegram checklist and timer identity update (v38)

- The daily checklist is sent as two separate group messages, one for each approved Telegram student ID. Each message identifies its owner by display name and shows only that student's saved checklist progress. Both students can see both messages and encourage one another.
- Checklist buttons are owner-bound. The other student can view the message but cannot change the owner's checklist by pressing its buttons.
- Individual timer panel updates identify the student who performed the action. Shared timer actions remain labelled as shared.
- Configure optional `TELEGRAM_STUDENT_1_NAME` and `TELEGRAM_STUDENT_2_NAME` Netlify environment variables to replace the defaults `Student 1` and `Student 2`. Their order follows `ALLOWED_TELEGRAM_IDS`.
- Reminder delivery remains eligible after its scheduled time until successfully sent. Per-student checklist claims use distinct keys; failed claims can be reclaimed after two minutes.
- Apps Script validates real ISO dates, date ranges, and task IDs against the actual daily checklist length.
- Weekly reports explicitly flag when checklist history could not be loaded, rather than silently presenting a potentially incomplete study-day count.

Deploy the updated `Google_Apps_Script_Backend.gs` as a new Apps Script web-app version and deploy the complete project to Netlify. Keep the existing spreadsheet ID, KDF salt, `NETLIFY_API_SECRET`, Telegram bot tokens, webhook secret, group ID and approved Telegram IDs unchanged.
