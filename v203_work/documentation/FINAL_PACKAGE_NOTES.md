# Final package notes

This package includes the UPSC Prelims Preparation Studio source and the corrected Google Calendar integration using Apps Script `CalendarApp` (not Google Calendar API credentials or OAuth client secrets).

## Calendar architecture
- One shared Google Calendar for the common 108-day plan, visible to both students.
- One individual Google Calendar per student for that student's own personal study records.
- Calendar creation, sharing, server-side event validation, event registry and safe stale-event cleanup are implemented in Apps Script.
- Existing `NETLIFY_API_SECRET` and Apps Script deployment URL remain in use.

## Important
- The Apps Script owner must merge the supplied manifest scopes, run `authorizeCalendarApp_`, and deploy a new Web App version executing as the owner.
- Each student must register a distinct Google email and accept the sharing invitations.
- Do not run `setupDatabase()`, change `KDF_SALT`, or delete/edit `EncryptedRecords` as part of this calendar update.
- Live Google account permissions, invitations and event sync remain deployment tests; they are not claimed as completed by static source checks.

See `GOOGLE_CALENDAR_INTEGRATION_SETUP.md` for the exact procedure and checklist.
