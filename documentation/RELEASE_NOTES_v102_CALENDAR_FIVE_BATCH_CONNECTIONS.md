# v102 — Calendar reconnect every five batches

- Keeps the safe 3-events-per-request batch size.
- Completes five sequential requests, releases the shared calendar sync lease, pauses briefly, then claims a fresh lease for the next five requests.
- Retains one overall sync ID and ordered completion ledger across all windows.
- Stale managed events are reconciled only once after every batch in the entire sync is confirmed. No cleanup occurs at intermediate five-batch boundaries.
- Failed sessions can be cancelled even during the brief lease-free boundary; only that user’s matching sync state is cleared.
- No dashboard/template redesign and no student/calendar records are reset.
- Deploy the Netlify package and the Apps Script backend together.
- Static validation only; live Google Calendar sync must be verified after deployment.
