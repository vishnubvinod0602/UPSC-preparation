# v103 — Calendar batch ID verification and deletion safeguards

- Every batch receives a deterministic SHA-256 fingerprint over its event scope, stable source ID, date, title and description.
- If a request is retried after a timeout, the backend verifies that the same batch index contains the exact same payload and returns the prior success without creating/updating events again.
- Reusing a completed batch index with changed IDs or event content is rejected before calendar mutation.
- Each completed batch has a compact receipt recording its fingerprint and expected event count.
- Before final reconciliation, the backend verifies all batch receipts, checks that the registry contains exactly the expected number of current-sync events, rejects duplicate registry IDs, and verifies every actual Google Calendar event ID and marker.
- If any ID/count/marker check fails, finalization stops and deletes no stale events.
- When pruning old registry rows, an event ID referenced by the current sync is protected from deletion even if an older duplicate registry row points to that same event.
- Existing stable source IDs and marker-based upsert behavior are retained; the website template and dashboard are unchanged.
- Deploy the website ZIP and the included Apps Script backend together. Live Google Calendar testing is still required.
