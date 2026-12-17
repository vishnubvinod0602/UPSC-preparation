# Implementation summary — Google Calendar via Apps Script CalendarApp

- Removed the Google OAuth start/callback endpoints and refresh-token storage flow.
- Added an authenticated student email registration action routed through the existing Netlify session and `NETLIFY_API_SECRET` Apps Script bridge.
- Apps Script creates one shared 108-day calendar and one personal calendar per student, all owned by the Apps Script execution account.
- Both registered Google email addresses are invited as viewers to the shared calendar. Each student is invited only to their own personal calendar.
- The frontend marks shared plan entries with `scope: "shared"` and personal records with `scope: "personal"`; Apps Script routes them to the matching calendar.
- All-day event upserts use a stable app marker in the description to update existing app-created events instead of duplicating them.
- Timezone: Asia/Kolkata.

## Static validation performed
- Netlify API module syntax checked.
- All inline JavaScript in `public/index.html` syntax checked.
- Apps Script source parsed successfully with JavaScript syntax parser.
- OAuth endpoint files removed from this package.

## Not performed
No live Apps Script authorization, calendar creation, Google sharing invitation, student account access, Netlify deployment, or real calendar sync was executed. These require the project owner's Google account and production environment. Follow `GOOGLE_CALENDAR_INTEGRATION_SETUP.md` after deployment.
