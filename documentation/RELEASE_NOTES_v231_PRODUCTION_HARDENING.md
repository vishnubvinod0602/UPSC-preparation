# v231 Production Hardening Release

## Scope

This release addresses the CSS and documentation issues identified in the v230 review. GS/CSAT generation, Gemini configuration, Apps Script contracts, spreadsheet schemas, and student records are intentionally unchanged.

## Fixes

- Scoped box-sizing normalization to the authenticated workspace instead of the entire document, protecting login and Telegram Mini App surfaces.
- Reduced the dashboard preparation-body gap from a 36px maximum to a 20px maximum.
- Added an explicit tablet layout range (701–1024px) with constrained two-column content grids and three-column KPI grids.
- Added narrow-screen safeguards for compact headers, card content wrapping, and 320px-class viewports.
- Advanced the service-worker cache to v231 and updated the responsive stylesheet cache key.
- Replaced documentation wildcard examples in the documentation index with a concrete file inventory.
- Updated CSS architecture, approved-design, and navigation cache regression expectations.

## Validation

`npm run build` passes, including static JavaScript/Apps Script validation and the complete existing regression suite.

No live Gemini, Netlify, Telegram, or Google Apps Script requests were made as part of this local validation. Deploy the frontend to Netlify and verify authenticated desktop/tablet/mobile views after release.
