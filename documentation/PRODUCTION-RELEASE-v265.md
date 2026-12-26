# UPSC Study Website v265 — Netlify build runtime fix

## Why this release
The reported Netlify log only shows that `npm run build` exited with code 1; it does not include the failing test's stderr/stdout. The complete v264 build was reproduced locally and all tests passed on Node.js 22.16.0.

## Changes
- Pins Netlify's build runtime to Node.js 22.16.0.
- Adds `.nvmrc` and `.node-version` for consistent local/CI runtime selection.
- Declares the Node.js engine range in package.json.
- Adds an explicit runtime preflight as the first build step, with an actionable error if Netlify runs another major version.
- Preserves the v264 Gemini primary/backup API key rotation and all existing features.

## Validation
Run `npm run build` on Node.js 22.16.0. The complete suite is expected to report the runtime first, then run all existing regression tests.
A generic Netlify exit-code message is not enough to identify any additional failure. If this release still fails, the full log section beginning at the first `Error:` or `FAIL` is required to fix the exact failing check.
