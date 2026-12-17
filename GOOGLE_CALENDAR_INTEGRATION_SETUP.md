# Google Calendar integration — Apps Script CalendarApp (no Google API credentials)

## Calendar design
- One shared calendar: **UPSC CSE · Shared 108-Day Plan**. Both registered student Google accounts receive viewer access. Only shared 108-day plan entries, checkpoints, daily CSAT reminders and scheduled shared mocks are published here.
- One individual calendar per student: **UPSC CSE · Personal**. Each student receives viewer access only to their own individual calendar. Their personal study, GS/CSAT records, PYQs, revisions and error reviews are published there.
- The Apps Script owner account creates and owns all three calendars. The owner can access all calendars. Student 1 and Student 2 cannot see each other’s individual calendar through this integration.
- Sync is manual and one-way from the study website to Google Calendar. Existing Google-only events are not modified or deleted. Existing app events are updated on subsequent syncs using a stable marker to avoid duplicates.

## Required setup (no Google Calendar API / OAuth client)
1. In the existing Google Apps Script project, replace/update `Apps_Script_Storage_Isolation.gs` with this package version.
2. Keep the existing Script Property `NETLIFY_API_SECRET` unchanged. Do not add `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, or `GOOGLE_TOKEN_ENCRYPTION_KEY`.
3. In Apps Script, select `doPost` and run it once from the editor only if prompted for authorization is not otherwise triggered; preferably run the helper `authorizeCalendarApp_` once. Accept Google Calendar permissions for the script owner account.
4. Deploy a new version of the existing Web App, executing as **the script owner**. Keep the existing Netlify-to-Apps-Script access arrangement and `APPS_SCRIPT_URL`.
5. Deploy the Netlify package. No Google Cloud project, Calendar API enablement, OAuth consent screen, client ID or client secret is required.

## Student setup
1. Each student signs in to their own UPSC dashboard account and opens **Study calendar → Google Calendar integration**.
2. Enter the Google account email they use with Google Calendar and choose **Save Google email & share calendars**.
3. Google Calendar sharing invitations are sent: both students receive viewer access to the shared 108-day calendar; each student receives viewer access to their own personal calendar.
4. Accept the invitations in Google Calendar/email.
5. Use **Sync now** whenever the shared plan or personal records change.

## Important access model
The existing `NETLIFY_API_SECRET` authenticates requests from Netlify to Apps Script; it does not itself grant Google Calendar access. Calendar access is granted to the Apps Script owner when authorising `CalendarApp`. Apps Script creates and manages calendars owned by that account, then shares them with the student email addresses entered in the dashboard. The students do not individually OAuth-connect their calendars.

## Verification checklist
- Register Student 1 email; verify shared calendar and Student 1 personal calendar invitations.
- Register Student 2 email; verify the same shared calendar invitation and Student 2 personal calendar invitation.
- Confirm Student 1 cannot see Student 2 personal calendar and vice versa.
- Sync twice; verify app events are updated rather than duplicated.
- Confirm shared 108-day events appear in the shared calendar, while personal entries appear only in the respective individual calendar.
- Confirm timezone is Asia/Kolkata.

## Safety
Do not run `setupDatabase()`, change `KDF_SALT`, or modify/delete `EncryptedRecords`. The calendar integration adds only the `GoogleCalendarStudents` mapping sheet and Script Properties for the shared calendar ID. Static checks do not prove live Google permissions, invitations, sharing or sync; complete the checklist before production sign-off.
