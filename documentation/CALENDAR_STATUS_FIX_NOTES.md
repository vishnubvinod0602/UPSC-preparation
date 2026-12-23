# Google Calendar status fix

The console error identified an invalid Apps Script call: `CalendarApp.Calendar.addViewer()` is not a supported method. The built-in Calendar service can access calendar objects, but calendar-level ACL sharing must be managed separately (for example in Google Calendar settings or through the Calendar API with the required service/scopes).

This patch removes calls to `addViewer` and `removeAccess` from the Apps Script Calendar object. The status check is now read-only: it verifies that the deployment owner can access the registered personal calendar and shared calendar. It explicitly does not claim to verify recipient ACL permissions.

Existing calendar IDs, student registration rows, events, script properties, and encrypted records are not reset or deleted. Existing manual sharing settings are not changed.
