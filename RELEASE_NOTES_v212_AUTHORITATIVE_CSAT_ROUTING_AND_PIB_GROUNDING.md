# v212 — Authoritative CSAT routing, PIB grounding, and deployment package

## Fixes
- CSAT student API now loads the selected date's authoritative planner row from Apps Script and derives full versus mini mode server-side. Client-supplied subject, focus, and `miniMode` are ignored.
- CSAT API validates the requested day/date against the published planner record before reading the bank.
- Gemini CSAT current-affairs concept generation now accepts only official PIB grounding URLs; non-PIB grounding sources are excluded and a bank is not returned without PIB grounding.
- PIB GS question generation now uses Google Search grounding and verifies each question object has grounding support tied to the exact PIB URL it cites. Non-PIB-only support is rejected.
- PIB discovery now requires at least two distinct grounded releases per active quarter from 1 January 2026 through the selected date. It fails closed when date-window coverage is insufficient.
- Corrected CSAT mini-mode retry progress to report four-question units (and total 4), not ten-question sets.
- Advanced service-worker cache to v212.
- Repackaged with `netlify.toml`, `package.json`, `public/`, and `netlify/functions/` at the ZIP root.

## Verification
- Full `npm run build` passed from the project root.
- Full build passed again after extracting the final ZIP at its root.
- Added regression coverage for per-question PIB grounding, quarter coverage, server-authoritative CSAT mode, and mini retry accounting.
- ZIP integrity verified.

## Production limitations
No live Gemini, Google Search grounding, Netlify, Apps Script, Google Sheets, or Telegram requests were made. Grounding metadata validation confirms source linkage for each generated question but is not a human editorial fact-check. Search results may not cover every PIB release in the date window; the generator fails closed when it cannot establish minimum quarter coverage.
