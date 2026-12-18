# Ten-event sequential calendar sync

- The frontend sends up to 10 events in each request.
- Each request is awaited before the next request begins; batches are sequential, not concurrent.
- Netlify and Apps Script both enforce a maximum of 10 events per request.
- Progress reports confirmed events and request number only after a successful response.
- Failed requests stop the sequence; rerunning sync reuses stable source keys and does not bulk-delete existing events.
- The shared 15-minute lease is renewed and ownership-checked for each batch.
- Finalization runs only after every batch has been confirmed.

Deploy the Apps Script new version and the Netlify package together. Static validation only; no live calendar call was made.
