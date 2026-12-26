# Fifteen-event sequential calendar sync

- The frontend sends 1–15 events in each request; empty batches are rejected at the browser, Netlify, and Apps Script layers.
- Each request is awaited before the next request begins; batches are sequential, not concurrent.
- Netlify and Apps Script both enforce a maximum of 15 events per request.
- The frontend verifies the exact batch index, total batch count, completion flag, and event count before proceeding.
- The backend validates every event in a batch before writing any event from that batch.
- A batch context reads the event registry once and caches calendar-day lookups within that batch to reduce repeated Sheets and Calendar reads.
- Failed requests stop the sequence; retries use stable source keys and do not run stale-event cleanup.
- The shared 15-minute lease is renewed and ownership-checked for each batch.
- Lock status is polled every 15 seconds only while the tab is visible; overlapping requests are suppressed.
- Finalization runs only after every batch has been confirmed in sequential order.

Deploy the Apps Script new version and the Netlify package together. Static validation only; no live calendar call was made.
