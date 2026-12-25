# v213 — Quarterly PIB grounding, CSAT passage grounding and canonical planner routing

## Changes

- Replaced one broad PIB Google Search request with independent Gemini Google Search grounding requests for each calendar quarter intersecting 1 January 2026 through the selected date.
- Each quarter must return at least two distinct, date-valid official PIB releases whose exact URLs appear in Gemini grounding metadata. Requests run concurrently to keep the scheduler within its bounded execution budget. Missing quarter coverage fails closed.
- No PIB archive pages or RSS feeds are fetched.
- Added CSAT-level provenance validation: the concept note and each reading passage must map to Gemini grounding support that references an exact PIB URL and title listed in the structured sources array.
- Added canonical planner subject-code support. Explicit `subjectCode`, `subjectId`, `canonicalSubject` or `subjectKey` takes precedence over the display label; known CSAT aliases are mapped explicitly, while mixed GS/CSAT labels remain non-CSAT unless an explicit CSAT code is supplied.
- Updated CSAT prompts to require PIB-grounded support for current-affairs claims in the concept note and both passages.
- Advanced service-worker cache to v213.
- Added regression tests for quarter-specific requests, missing quarter fail-closed behaviour, canonical subject IDs, aliases, and CSAT concept/passage grounding.

## Verification

- `npm run build` passed.
- Final extracted ZIP build passed.
- ZIP integrity passed.

## Production limitations

Automated tests use mocked Gemini responses. Live Google Search grounding, PIB search completeness, Netlify execution timing, and Google Sheets/Apps Script integration were not tested. Gemini grounding support establishes source linkage, not a complete human editorial fact-check.
