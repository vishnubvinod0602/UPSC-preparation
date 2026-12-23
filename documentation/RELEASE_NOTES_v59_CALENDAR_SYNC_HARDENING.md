# v59 — Calendar sync hardening and performance

- Rejects empty and oversized batches in the browser, Netlify function, and Apps Script backend. Empty sync payloads cannot reach finalization.
- Validates every event in a batch before any calendar mutation, including date, scope, source key, approved shared-plan identity, and duplicate keys.
- Enforces sequential batch order server-side while allowing safe idempotent retries of an already-confirmed batch.
- Verifies the complete batch response (index, total, completion flag, and exact event count) in the browser before advancing.
- Reads the event registry once per batch, caches per-calendar/per-day event lookups, and groups registry writes into contiguous range updates plus one append operation.
- Uses visible-tab-only 15-second lock polling, skips hidden tabs, and suppresses overlapping status requests.
- Preserves owner-checked locks and stale-event cleanup only after all batches are confirmed.

## Validation

- `node scripts/validate-build.mjs` — passed.
- `node scripts/verify-calendar-sync-lock.mjs` — passed.
- `node --check netlify/functions/api.mjs` — passed.
- No live Google Calendar or deployed Netlify request was made.

Deploy the Netlify package and the matching Apps Script source together. Existing Google Calendar events are not modified by creating this release; changes take effect on the next user-initiated sync.
