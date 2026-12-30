# Release v361 — GS + Current Affairs implementation audit

## Verified daily composition
- Valid non-CSAT planner day: exactly 10 questions from the active planner-subject GS bank plus exactly 5 questions from the active administrator-imported Current Affairs bank (15 total).
- The 10-question GS request and 5-question CA request use separate bank readers and separate claim ledgers. CA retries reuse the request ID and verify the exact requested claim size.
- CSAT-only planner days do not load the GS bank and remain on the Current Affairs-only route. Dates without a planner entry retain the 15-question Current Affairs fallback.
- The student status line now explicitly displays the 10 GS + 5 Current Affairs composition.

## Regression scope
- Existing v360, v359, v358, v357, v356, v351 and v352 regression tests retained.
- Added `test-v361-gs-ca-composition-audit.mjs` to the build chain.
- Static validation and targeted GS/CA routing, claim allocation, renderer, manual Excel import and preservation tests passed locally.
- No live Netlify, Apps Script, Google Sheets or student-account integration was exercised; deployment must be verified separately.
