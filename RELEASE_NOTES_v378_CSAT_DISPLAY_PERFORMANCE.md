# v378 — CSAT display reliability and load-time optimisation

- Fixed the API response contract: ready CSAT responses now preserve `miniMode`, `compactMode`, `deliveryCount`, and the bank's actual total instead of hardcoding full-bank mode.
- This prevents the browser from interpreting a four-question mini bank as a ten-question set and rejecting it before rendering.
- Added defensive client-side question normalization for `stem`/`question`/`text` and `options`/`choices` while retaining strict four-option and answer-index validation.
- Added a regression test for the CSAT response contract and loading performance styles.
- Applied `content-visibility:auto` to below-the-fold authenticated workspace cards where supported, reducing initial rendering/layout work without changing data loading or removing panels.
- Bumped service-worker cache and release identifiers to 1.0.378.

Live Apps Script, spreadsheet, Gemini provider and browser-device checks still require deployment and live verification.
