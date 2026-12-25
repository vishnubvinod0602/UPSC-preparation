# v193 — Controlled CSS Phase 1 + Phase 2

- Based on complete v192 source; no application features or backend APIs removed.
- Phase 1: audited active stylesheet order, duplicate declarations and override counts. No safe
  within-rule duplicate declarations were found; high-impact `!important` rules were retained
  instead of mass-deleted.
- Phase 2: added canonical design-token foundation at
  `public/dashdark/upsc-design-tokens.css` and documented stylesheet ownership in
  `documentation/CSS_REFACTOR_v193.md`.
- Main website loads tokens before foundation/dashboard/approved styles. Telegram Mini App uses
  the v193 cache-busted approved stylesheet URL.
- Service worker shell cache advanced to v193 and precaches the token stylesheet.
- Added `scripts/test-css-architecture.mjs` to guard token order, cache setup and retained layers.
- Full project regression suite passes. No live Netlify, Apps Script or Google Sheets calls were made.
