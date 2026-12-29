# v303 — Netlify build regression fix

Fixed the stale package-version assertion in `scripts/test-v297-website-calendar-clear.mjs`.
The calendar-clear regression test now expects the current package version, 1.0.303.
No calendar logic, data, Apps Script behavior, or user records were changed.
