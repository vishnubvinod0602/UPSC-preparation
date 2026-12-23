# Google Calendar integration summary — Apps Script CalendarApp

- No Google Calendar REST API credentials, OAuth client ID/secret, OAuth consent screen, or refresh-token storage are used.
- Netlify authenticates to Apps Script using the existing `NETLIFY_API_SECRET` bridge.
- Apps Script `CalendarApp` creates one shared 108-day calendar and one personal calendar per student, owned by the Apps Script execution account.
- Both registered student emails are viewers of the shared calendar; each student is a viewer only of their own personal calendar.
- Shared event keys/dates and personal event key formats are validated server-side.
- Calendar creation and registration are protected by `LockService`.
- App-managed events are tracked in `GoogleCalendarEventRegistry`; repeat sync updates existing events, and stale cleanup deletes only registered app-managed events.
- Students can change their registered Google email. The previous email is removed from the relevant calendar sharing permissions; duplicate email assignment across students is rejected.
- Timezone: Asia/Kolkata.

See `GOOGLE_CALENDAR_INTEGRATION_SETUP.md` for deployment and live verification. Static validation does not establish that live Google sharing or sync has been tested.
