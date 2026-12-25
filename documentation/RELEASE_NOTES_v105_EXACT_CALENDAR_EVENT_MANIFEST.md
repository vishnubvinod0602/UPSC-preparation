# v105 — Exact calendar event manifest verification

## Changes
- Each successfully written calendar batch now stores an exact manifest for every event: calendar ID, owner/scope identity, source key, Google Calendar event ID, and ownership marker.
- The manifest is written only after the batch's calendar upserts and registry flush complete.
- Finalization validates every receipt's manifest, rejects duplicate or missing identities, checks that each manifest entry belongs to the expected shared or personal calendar, and compares the complete manifest against the sync's registry rows.
- Each matched registry event is fetched from Google Calendar and its ownership marker is checked before stale-event cleanup is allowed.
- Any missing, extra, duplicated, mismatched, or unverifiable entry aborts finalization before cleanup. Existing calendar events and registry rows are not reset as a workaround.
- Existing retry/lease behavior and the five-batch connection windows are retained.

## Deployment
1. Deploy the updated Netlify package.
2. Replace the backend source in the existing Google Apps Script project and create a new deployment version, retaining the existing Web App URL, execution identity, access settings, Script Properties, spreadsheet/database ID, API secret, calendar IDs, and registry rows.
3. Do not run any hard-reset or calendar-reset action.
4. A sync already in progress under the older receipt format will fail closed at finalization because its receipts do not contain exact manifests. Start a fresh sync after deploying both sides; this does not delete existing calendar events. The new sync must complete and pass exact verification before stale-event cleanup can run.

## Validation
Static build validation, Apps Script syntax validation, and calendar lock protocol validation passed. No live Netlify, Apps Script, or Google Calendar requests were made; live end-to-end sync and timeout behavior remain to be tested in the deployed environment.
