# Calendar sync-session ID compatibility fix

## Defect addressed
The sync-session ID is now generated in a stable, URL-safe ASCII format (`gcal_` plus 128-bit hexadecimal randomness). This avoids dependence on variable-length `Math.random().toString(36)` output and makes the ID format unambiguous across browser, Netlify and Apps Script boundaries.

## Consistent handling
- Browser creates one session ID and reuses it for all batches, finalization and cancellation.
- Netlify API trims incoming IDs before validating and forwarding them.
- Apps Script trims incoming IDs before validation and session ownership checks.
- Existing accepted character set and 12–100 character length constraint remain compatible.

## Validation
`npm run build` passed, including project syntax checks and shared-lock protocol checks. No live Netlify, Apps Script or Google Calendar request was made. Deploy the matching frontend, Netlify function and Apps Script backend together; then start a fresh sync rather than resuming an old browser session.
