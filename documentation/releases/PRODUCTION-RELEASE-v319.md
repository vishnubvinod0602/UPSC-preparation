# UPSC Study Website v319 — Audit Corrections

## Corrections found during the v318 full-source audit
- Fixed the Calendar diagnostic to read the actual `calendarDiagnostics` object nested inside the Netlify API response. It now evaluates Calendar permission, spreadsheet access, student registry, shared-calendar configuration/accessibility and saved student-calendar accessibility rather than falsely treating the wrapper as the diagnostic payload.
- Admin notification settings now report a warning when Telegram credentials or recipient destinations are not configured, instead of marking the feature healthy merely because settings were readable.
- Kept the Gemini per-account request timeout active through response-body parsing; a stalled response body is now correctly classified as a timeout.
- Rotated the service-worker cache to v319 so deployed clients refresh the updated shell.
- Added targeted regression checks for all of the above.

## Verification
- Full `npm run build` passed after the changes.
- Static validation and Apps Script syntax checks passed.
- The archive integrity check passed.
- No live Netlify, Google Apps Script, Google Calendar, Telegram or Gemini requests were performed as part of this source audit.
