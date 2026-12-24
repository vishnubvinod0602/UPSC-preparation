# v58 — Calendar sync batch size increase

- Increased the sequential Google Calendar sync batch size from 10 to 15 events across the browser, Netlify function, and Google Apps Script backend.
- This reduces the number of network round trips by roughly one-third for large syncs (for example, 150 events now require 10 batch requests instead of 15).
- Kept batches sequential because the shared-calendar lock, ownership checks, and ordered finalization protect both students from overlapping writes and unsafe stale-event deletion.
- Updated the browser, Netlify function validation, and Google Apps Script validation together so all layers enforce the same limit.
- Updated the static protocol verifier and calendar sync documentation.
- Preserved sequential processing, shared sync locking, ownership checks, and finalization safeguards.

Validation: run `npm run build` from this project directory. This is a static implementation check; no live Google Calendar or Netlify requests are performed.
