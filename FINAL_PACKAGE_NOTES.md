# Final package correction

The race-condition fix is included in both copies of the source files:
- `UPSC-preparation/netlify/functions/telegram-timer.mjs`
- `timer-work/UPSC-preparation/netlify/functions/telegram-timer.mjs`
- `UPSC-preparation/Apps_Script_Storage_Isolation.gs`
- `timer-work/UPSC-preparation/Apps_Script_Storage_Isolation.gs`

The nested `timer-work/UPSC-preparation` directory is the Netlify deployment project. Its Telegram timer handler and Apps Script source were synchronised with the corrected top-level copies.

This package has been checked statically only. No live Telegram, Apps Script, Google Sheets, or production website actions were performed.


## Google Calendar integration
- Added per-student Google OAuth connection and secure encrypted token storage.
- Added manual sync of the shared 108-day plan and each student's own personal calendar events to their primary Google Calendar.
- See `GOOGLE_CALENDAR_INTEGRATION_SETUP.md` for Google Cloud, Netlify environment variables, Apps Script deployment, and verification steps.
- This release provides one-way website-to-Google publishing with manual sync; it does not import Google-only events or run a background one-minute sync.
