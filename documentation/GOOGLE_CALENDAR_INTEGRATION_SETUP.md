# Google Calendar integration — corrected Apps Script CalendarApp implementation

## Calendar design
- **One shared calendar:** `UPSC CSE · Shared 108-Day Plan`. Both registered students receive viewer access. It contains the common 108-day plan, checkpoints, daily CSAT reminders and scheduled shared GS mocks.
- **Two personal calendars:** one for each student. A student receives viewer access only to their own personal calendar. Their personal study, mock, CSAT, PYQ, revision and error-review records are routed there.
- All three calendars are created and owned by the Apps Script execution account. The owner can access all three calendars. Students do not receive access to each other's personal calendars through this integration.
- Sync is manual and one-way from the website to Google Calendar. It updates app-managed events and removes obsolete app-managed events from the registry. It does not import Google-only events or delete ordinary events created manually in Google Calendar.

## Important distinction
This implementation does **not** use the Google Calendar REST API, Google OAuth client ID/secret, OAuth consent screen, or refresh tokens. It uses the Apps Script built-in `CalendarApp` service. The existing `NETLIFY_API_SECRET` authenticates Netlify-to-Apps-Script requests; it does not grant Calendar permissions. The Apps Script owner must authorise `CalendarApp` once.

## Apps Script deployment
1. Open the **existing** Apps Script project used by the website.
2. Update the existing Apps Script project using the canonical complete source `backend/apps-script/Google_Apps_Script_Backend.gs`. `Apps_Script_Storage_Isolation.gs` is a compatibility/placeholder file, not the canonical backend. Preserve the existing spreadsheet ID, `NETLIFY_API_SECRET`, and all existing Script Properties.
3. In Project Settings, enable **Show `appsscript.json` manifest file**. Merge the manifest at `backend/apps-script/appsscript.json` (timeZone, V8 runtime and OAuth scopes) into the existing manifest. Do not overwrite unrelated project settings or dependencies.
4. In the editor, select and run `authorizeCalendarApp_`. Approve Calendar and spreadsheet permissions as the Apps Script owner. Use the calendar authorization helper present in the canonical Apps Script source; confirm its exact function name in the Apps Script editor before running it.
5. Deploy > Manage deployments > Edit the existing Web App deployment > select **New version**. Execute as **Me (the script owner)**. Keep the existing access setting required by the Netlify backend. Do not create a new spreadsheet or run `setupDatabase()`.
6. Keep the existing Apps Script deployment URL and `NETLIFY_API_SECRET` configuration in Netlify. No new Google API secrets are required.
7. Deploy the updated website files to Netlify.

## Student setup
1. Each student signs in with their own website account and opens **Study calendar → Google Calendar integration**.
2. Enter a distinct Google account email for each student and select **Save Google email & share calendars**.
3. The first registration creates the shared calendar and that student's personal calendar. The second registration reuses the same shared calendar and creates the second student's personal calendar.
4. Accept the Google Calendar sharing invitations. Both students should see the shared 108-day calendar; each should see only their own personal calendar.
5. Use **Sync now** after changing the shared plan or personal records. Sync is not automatic/background.
6. If a student changes Google accounts, enter the new email and select **Update Google email**. The old email's access is revoked from that student's personal calendar and the shared calendar, then the new email is invited. Each student must use a different email.

## Server-side protections
- Shared events are accepted only for recognised 108-day plan day keys and the fixed scheduled GS mock dates. A shared plan day must match its expected date.
- Personal events must use a recognised personal record-type key and are routed only to the authenticated student's mapped calendar.
- Calendar creation/registration and the complete sync operation use a script lock to prevent concurrent calendar mutations.
- The event registry records only events created/managed by this integration. Shared stale cleanup runs only after the full 108-day plan payload is validated; ordinary Google Calendar events are not deleted. Personal events are upserted but are not bulk-deleted during sync, preventing accidental loss when a student record list is temporarily incomplete.
- Event identifiers are stable, so repeated sync updates rather than duplicates app-managed entries.

## Verification checklist — required before production sign-off
- [ ] Run the public `authorizeCalendarApp` function and confirm successful permission grant.
- [ ] Register Student 1 and verify shared + Student 1 personal invitations.
- [ ] Register Student 2 and verify the same shared calendar + Student 2 personal invitations.
- [ ] Verify Student 1 cannot see Student 2's personal calendar, and vice versa.
- [ ] Sync twice and confirm there are no duplicate app-managed events.
- [ ] Change/delete an app record, sync again, and verify only the corresponding registered app event is updated/removed.
- [ ] Create an ordinary manual Google Calendar event and verify sync never deletes it.
- [ ] Attempt an invalid shared event through the backend and verify it is rejected.
- [ ] Change one student's Google email and verify the old email loses access while the other student's access remains.
- [ ] Confirm all-day dates display in Asia/Kolkata.

## Data safety
The integration adds `GoogleCalendarStudents`, `GoogleCalendarEventRegistry`, and one Script Property for the shared calendar ID. It does not require changing `KDF_SALT`, deleting `EncryptedRecords`, or running `setupDatabase()`. Back up the spreadsheet and existing Apps Script project before deployment.

## Testing status
Static syntax and package checks are performed on this release. Live Calendar authorisation, invitations, sharing isolation and sync require the project owner's Google account and production deployment; they cannot be honestly marked passed from a source-code inspection alone.

## Status interpretation
The dashboard labels a saved email as **Email registered**, not as a verified calendar connection. The Apps Script backend cannot confirm that the recipient accepted the invitation or that the student account can see the calendar. Verify visibility while signed into each student Google account.
