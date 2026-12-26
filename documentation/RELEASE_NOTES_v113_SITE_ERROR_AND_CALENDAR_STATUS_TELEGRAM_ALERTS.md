# v113 — Site error and Google Calendar status alerts

## Telegram group notifications
- Uses the existing `TELEGRAM_NOTIFY_BOT_TOKEN` notification/login bot and `TELEGRAM_GROUP_CHAT_ID`; no new secrets or bot are introduced.
- Reports uncaught browser JavaScript errors, unhandled promise rejections, failed resource loads, and authenticated API request failures to the configured Telegram group.
- Reports Google Calendar sync start, batch progress at five-batch milestones (and final batch), verification start/progress, success, and failure with the phase/batch/day/verification context available to the browser.
- Server validates the session and allowlisted user before forwarding a report. Alert type and text lengths are constrained; obvious credential strings are redacted.
- Client-side error alerts are throttled and reporting failures are swallowed so Telegram outages cannot interrupt site behaviour or create recursive errors.
- Calendar sync actions are excluded from generic API error reporting to avoid duplicate error alerts; the dedicated sync failure notification includes the detailed failure point.

## Deployment
- Deploy the complete frontend and Netlify Functions together.
- Keep the existing `TELEGRAM_NOTIFY_BOT_TOKEN` and `TELEGRAM_GROUP_CHAT_ID` values in Netlify. Ensure the notification bot is a member of the target group and can send messages.
- No Apps Script schema or data migration is required. Existing Apps Script deployment, records, calendar registry, Script Properties, passkeys, and calendar events remain unchanged.

## Validation boundary
- Static project validation, calendar lock protocol checks, exact event-manifest checks, JavaScript syntax checks, and ZIP integrity checks passed.
- No live Telegram delivery, deployed Netlify, browser, or Google Calendar test was performed.
