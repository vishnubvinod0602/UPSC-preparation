# v377 — Complete audit repairs and spreadsheet settings

## Admin Command Center
- Added a dedicated **Spreadsheet & storage settings** entry in the Admin Command Center feature grid.
- Consolidated storage diagnostics and known safe repair actions under the spreadsheet/storage settings destination.
- Retained the all-supported-sheets scan and safe duplicate-repair preview workflow.
- Retained the narrowly scoped `SentNotifications` header repair. It only changes A1 from `Date` to `CreatedAt` when the other three headers exactly match the known schema; data rows are untouched.

## Safety
- All spreadsheet repair endpoints require administrator authorization.
- Scans are read-only. Repairs are limited to explicit known-safe conditions and require administrator confirmation in the UI.
- Encrypted student records, KDF metadata, passkey credentials, historical attempts and archive sheets are not cleanup targets.
- PYQ Drive sync is restricted to the configured source folder and validates a complete source file before committing its questions.

## Other audit corrections
- Aligned stale release assertions and diagnostic warning text to 1.0.377.
- Kept CSAT current-session reset available in the Admin Command Center.
- Preserved the daily GS composition contract (10 GS + 5 CA) and independent CSAT workflow.

## Verification limits
- `npm run build` runs static validation and the complete automated regression suite.
- No live Netlify deployment, Apps Script execution, Google Sheet mutation, Gemini generation, or Google Drive scan is performed by the build. Provider quota/model access and live service availability must be verified in the deployed admin diagnostics.
