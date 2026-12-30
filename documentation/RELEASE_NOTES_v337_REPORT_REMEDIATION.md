# v337 — Diagnostics report remediation and deployment notes

This release carries forward the v336 safe storage-header repair and 25-second per-account Gemini diagnostic probe, with a new regression gate for the findings in the 30 Dec 2026 diagnostic report.

## Findings addressed in code

- `SentNotifications` has a narrowly scoped admin repair. It changes only A1 from `Date` to `CreatedAt` and only when B1:D1 exactly equal `Type`, `Recipient`, `Status`. It refuses unknown schemas and preserves all data rows. The administrator must deploy the updated Apps Script and explicitly confirm **Repair known notification header** in Admin → Administrator System Overview → Admin Operations.
- Gemini per-account diagnostic timeout is 25 seconds, and timeout is reported as a timeout/network health finding rather than being misreported as an invalid API key.
- The CSAT Gemini credential remains an additional shared GS fallback account.
- The report's deployment version was 1.0.328. Deploying this release is required before its fixes can appear in production diagnostics.

## Important operational limitation

A 25-second probe cannot make a slow, quota-limited, disabled, or unreachable Google AI Studio credential healthy. If an account still times out after deployment, verify that key in Google AI Studio, confirm its project/API access and quota, then remove or replace that credential in Netlify environment variables if it remains unusable. Do not delete working credentials based only on a timeout. At least one healthy account must remain available for generation.

## Deployment

1. Deploy the complete project root to Netlify; do not publish only `public/` as the repository root.
2. Update `backend/apps-script/Google_Apps_Script_Backend.gs` in Apps Script and deploy a new Web App version while preserving the existing URL and access policy.
3. In Admin, run the read-only storage diagnostic, then explicitly confirm the known header repair if it reports the exact legacy header.
4. Rerun Gemini account diagnostics. Compare each account's status and latency; do not treat a timeout as proof of an invalid key.
5. Verify the deployed release reports `1.0.337`.

No live Gemini or spreadsheet operations are performed by the build tests.
