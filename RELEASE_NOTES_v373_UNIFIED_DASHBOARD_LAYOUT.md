# v373 — Unified dashboard layout

## Scope
- Applied a consistent responsive layout system to all student workspaces and the Admin Command Center.
- Standardized content width, panel spacing, section headings, cards, entry tiles, tables, form controls, and mobile breakpoints.
- Kept existing dashboard sections, IDs, navigation handlers, data targets, and feature-specific workflows intact.
- Retained the server-backed study timer history and its dashboard display from v372.
- Bumped API/frontend release metadata and service-worker cache to v373.

## Validation
- `npm run build` passed, including the existing regression suite and the v373 unified-dashboard layout checks.
- No live Netlify deployment or Google Apps Script/Sheets mutation was performed.
