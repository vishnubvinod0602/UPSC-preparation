# v57 — Loading and cache reliability fixes

## Fixes
- Moved all service-worker `FetchEvent.waitUntil()` calls to the synchronous fetch-event dispatch path.
- Reworked navigation caching so the first visit uses a single network request while repeat visits can render the cached app shell immediately.
- Background refreshes now use `fetch(..., { cache: 'reload' })` to bypass stale browser HTTP cache entries before updating the service-worker cache.
- Bumped the service-worker cache namespace to `upsc-studio-shell-v57` so clients do not retain the previous cache strategy.
- Changed `/dashdark/*` to `no-cache, must-revalidate` because theme assets are not consistently fingerprinted.
- Added high-priority preload hints for the main Hummingbird and dashboard stylesheets.
- Kept authentication, API, personal-record and Telegram Mini App requests network-only.
- Kept the existing large inline application scripts intact to avoid risky execution-order or authentication regressions; modularization should be a separate tested change.

## Validation
- `node scripts/validate-build.mjs` — passed (113 project files).
- `node scripts/verify-calendar-sync-lock.mjs` — passed.
- `node --check public/sw.js` — passed.
- `netlify.toml` parsed successfully with Python TOML parser.
- No live service, browser, or performance tests were performed.
