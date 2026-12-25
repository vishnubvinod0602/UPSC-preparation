# Google Calendar implementation fixes

This release updates the Apps Script backend embedded in this website package and adjusts the dashboard status wording.

## Changes
- Uses the transaction-style email registration flow: the new email is committed only after both personal and shared calendar sharing calls succeed.
- Adds diagnostic logging for calendar sharing failures and API action failures.
- Reports a saved email as **Email registered**; it does not claim invitation acceptance or recipient visibility has been verified.
- Serializes the full calendar sync operation with a script lock.
- Validates the complete event payload before changing events, rejects duplicate keys, and requires all 108 study and 108 CSAT plan entries before shared stale-event cleanup.
- Does not bulk-delete personal calendar events during sync. This avoids deleting personal events when the dashboard temporarily submits an incomplete personal-record list.

## Deployment
1. Back up the current website project and Apps Script project.
2. Update the existing Apps Script project with `Apps_Script_Storage_Isolation.gs` from this package. Preserve Script Properties, spreadsheet ID, `NETLIFY_API_SECRET`, deployment URL, user credentials, encryption configuration, and all existing records.
3. Do not run `setupDatabase()` and do not change `KDF_SALT`.
4. Run the public `authorizeCalendarApp` function only if authorisation has not already succeeded.
5. Deploy the Apps Script web app as a new version, keeping the existing deployment URL and execute-as/access settings.
6. Deploy the website folder to the existing Netlify site. Keep `NETLIFY_API_SECRET` server-side.
7. Test one student first, then the second. Confirm actual shared and personal calendar visibility from each student Google account.

## Testing status
Static syntax/package checks only. No live Google Calendar, Netlify, Apps Script deployment, sharing ACL, or two-account test has been performed for this ZIP.
