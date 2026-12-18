# Sequential calendar sync

- The Sync button builds the event list once and sends at most 5 events per request.
- Each request is awaited before the next batch is sent. The next batch is never dispatched until the previous batch returns success.
- The frontend shows completed batch count, confirmed event count, percentage and a progress bar.
- Apps Script and Netlify enforce the same 5-event maximum.
- A failed batch stops the sequence. The user can retry; source-key upsert behavior makes completed batches safe to repeat.
- Stale-event deletion remains disabled during incremental batches, so a partial sync cannot delete events omitted from later batches.

Static validation only; deploy and test against the live Google Calendar before treating runtime behavior as verified.
