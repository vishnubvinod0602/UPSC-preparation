# v133 — Full-system static audit and dashboard visibility recovery

## Findings and corrections
- The supplied iPhone screenshot showed dashboard KPI labels without their values/icons. Added a late-loading, high-specificity visibility stylesheet for the KPI value, label and icon nodes, including narrow viewport sizing.
- Advanced the service-worker shell cache from v90 to v133 so installed clients discard the prior shell cache on activation; added the new critical stylesheet to the app shell.
- Expanded build validation to verify that local public assets referenced by the main HTML exist, and that the runtime visibility stylesheet is linked and precached.

## Audit coverage
- Ran syntax checks for JavaScript/Netlify functions and Google Apps Script source.
- Ran MRI RCA parsing, MRI edit/save, success-popup, CSAT reconciliation, calendar sync-lock and event-manifest regression suites.
- Inspected API action routing, admin-gated routes, session checks, Telegram Mini App signature/account checks, timer callback validation, schedule functions, service-worker network-only treatment of private APIs and deployment environment template.

## Limits
This is a source/package audit. It does not authenticate to the deployed Netlify site, Google Apps Script Web App, Google Sheets, Telegram bots/group, or live timer/calendar services. Those require the live deployment and credentials. No existing records, secrets, passkeys, calendars or configuration were reset.
