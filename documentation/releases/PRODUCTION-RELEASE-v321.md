# Production release v321 — repository cleanup and configuration consistency

## Changes
- Grouped root-level versioned release notes and audit reports under `documentation/releases/` without moving runtime or deployment paths.
- Added a root README documenting the repository layout, local validation and deployment boundary.
- Reconciled `.env.example` and `ENV.example`; both now describe the same multi-account Gemini key pool, including the primary key, one backup, additional backup keys and optional account labels.
- Bumped package version and service-worker cache namespace to v321.
- Added a regression test for repository structure, Netlify path contracts, environment-template consistency and release metadata.

## Preserved deployment contracts
Netlify still publishes `public/` and loads functions from `netlify/functions/`. The Apps Script source remains under `backend/apps-script/`. No student data, storage schema, authentication flow, API route, or external integration was intentionally changed.

## Deployment
Deploy the complete project root. Keep all actual secrets in Netlify environment variables and existing Apps Script properties. After deployment, run Admin → System Diagnostics and complete the live integration checks described in the consolidated deployment guide.
