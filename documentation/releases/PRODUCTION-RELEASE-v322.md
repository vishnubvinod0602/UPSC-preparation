# Production release v322 — Netlify environment-template build fix

## Netlify failure addressed

The supplied production build log failed in `scripts/validate-build.mjs` because the validator unconditionally opened the optional root `.env.example` file. The canonical `ENV.example` was present, but `.env.example` was absent from the Netlify checkout, causing `ENOENT` before the regression suite could run.

## Changes

- `ENV.example` is now the single canonical environment template required by the build.
- `.env.example` is an optional local-development copy. When present, the validator checks that it exactly matches `ENV.example`; when absent, validation continues.
- Updated the repository-structure regression test to accept the optional local copy.
- Added a v322 regression test for the missing-file scenario.
- Updated package version and service-worker cache namespace to v322, and refreshed prior regression expectations accordingly.
- Kept Netlify's runtime paths unchanged: `public/`, `netlify/functions/`, and `backend/apps-script/`.

## Verification

- Full `npm run build` completed successfully with `.env.example` deliberately absent.
- Static validation checked 469 project files.
- Existing regression suite and new v322 regression test passed.

## Deployment note

This corrects the exact build failure in the supplied Netlify log. It does not by itself verify live Netlify environment values or third-party integrations. Keep secrets in Netlify environment variables; do not commit real credentials to either example file.
