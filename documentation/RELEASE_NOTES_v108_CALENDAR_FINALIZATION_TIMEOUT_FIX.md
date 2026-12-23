# v108 — Resumable Google Calendar finalization

## Problem addressed
The previous implementation sent all batch writes in small requests, but then verified every event ID and deleted stale managed events in one final Apps Script request. The Netlify-to-Apps-Script request is bounded by a 25-second timeout, so large calendars could complete their writes and still fail during finalization.

## Changes
- Split finalization into a short preparation request followed by resumable verification and cleanup steps.
- Verify no more than two Google Calendar event IDs per Apps Script step.
- Complete all exact manifest, registry, calendar ID and ownership-marker checks before stale-event cleanup begins.
- Process stale registry entries in small, bounded cleanup steps; delete only events whose stored ownership marker still matches.
- Clear each processed stale registry row so a retry after a lost response is idempotent.
- Keep the same sync lease and finalization checkpoint between steps.
- Persist the pending sync ID in session storage. If a finalization request times out, the Sync now button remains available to replay already-completed batches and resume the same finalization session.
- Do not abort or discard the checkpoint after a finalization timeout.
- Keep unrelated manually-created calendar events untouched.

## Data safety
- No database reset, calendar reset, registry-wide deletion, Script Properties reset, passkey reset or student-record reset is performed.
- Existing batch receipts and event IDs are reused on retries.
- If an event, registry row or ownership marker does not match its manifest, cleanup stops before deleting stale managed events.
- If cleanup itself is interrupted, already-verified cleanup is resumable and idempotent.

## Deployment
1. Deploy the v108 Netlify package.
2. Update the existing Apps Script project with the v108 `Google_Apps_Script_Backend.gs` source and deploy a new Web App version.
3. Keep the existing Apps Script Web App URL, execution identity, access settings, database ID, Script Properties and Netlify environment variables.
4. Do not run any hard reset. If an old v107 sync had timed out, run Sync now after deploying both sides; batch upserts use existing registry identities and should not create duplicate managed events.

## Validation
- Project build validation passed.
- Apps Script and JavaScript syntax checks passed.
- Calendar sync lock protocol checks passed.
- Exact event manifest checks passed.
- Netlify API route and frontend action mapping checks passed.
- No live Netlify deployment or Google Calendar request was made in this validation.
