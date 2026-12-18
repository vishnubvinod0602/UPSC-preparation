# One-event sequential calendar sync

- The frontend sends exactly one event in each request.
- Each request is awaited before the next request begins.
- Netlify and Apps Script both enforce a maximum of one event per request.
- Progress reports confirmed events and request number only after a successful response.
- Failed requests stop the sequence; rerunning sync reuses stable source keys and does not bulk-delete existing events.

This deliberately prioritizes compatibility with older deployed 5-event guards. Deploy the Apps Script new version and the Netlify package together. Static validation only; no live calendar call was made.
