# v125 — MRI RCA reliability audit and Telegram Mini App UI polish

## Fixes
- MRI question-number parsing now always returns a `numbers` array, including for empty fields. This prevents the save path from throwing when an RCA category is blank (for example, when there are zero incorrect answers or some categories are unused).
- MRI save validation uses the parser's unique expanded question-number list, rejects question numbers beyond the paper's maximum (GS: 100; CSAT: 80), and verifies that each incorrect question is mapped exactly once.
- The edit flow continues to hydrate RCA inputs by reason name and merge legacy/unrecognized GS reasons into Miscellaneous rather than relying on array order.
- Telegram Mini App schedule and activity row styling now targets the actual generated `.task` and `.row` elements.
- Added focused MRI RCA parser tests for empty values, Q-prefixed numbers, ranges, duplicate numbers and invalid entries; included them in `npm run build`.

## Validation
- `npm run build` passed.
- Project JavaScript and Apps Script syntax checks passed.
- MRI RCA parser tests passed.
- Calendar sync lock protocol checks passed.
- Exact calendar event manifest checks passed.
- ZIP integrity check passed.

No live Netlify, Google Apps Script, Telegram, browser, or database requests were made. Deploy and verify in the configured environment before relying on live service behaviour.
