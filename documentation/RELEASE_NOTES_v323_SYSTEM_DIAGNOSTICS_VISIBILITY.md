# v323 — System Diagnostics visibility and navigation fix

## Root cause
The consolidated `Admin System Diagnostics` panel was nested inside the Communications admin view. The Admin dashboard's `Security diagnostics` tile opened a different view (`diagnostics`) for encryption migration checks. As a result, administrators could not discover the consolidated system health panel from the dashboard.

## Changes
- Added a dedicated **System diagnostics** tile to the Admin Command Centre dashboard.
- Moved the consolidated `systemDiagnosticsPanel` into its own `system` admin view.
- Added explicit routing from `systemDiagnosticsPanel` to the `system` view.
- Added `system` to the admin view allowlist.
- Kept encryption migration diagnostics separate under **Security diagnostics**.
- Added a regression test that checks tile, panel, route and run button placement.
- Bumped app and service-worker cache version to v323.

## Verification
`npm run build` passed, including the v323 visibility regression test. Apps Script syntax check and Netlify API syntax check passed. Static validation checked 473 project files. No live third-party service requests were made as part of this source-level verification.
