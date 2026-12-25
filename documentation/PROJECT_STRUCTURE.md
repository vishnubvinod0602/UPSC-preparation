# UPSC Prelims Studio — Project structure

- `public/` — website, PWA assets and Telegram Mini App.
- `netlify/functions/` — Netlify serverless backend/API and Telegram webhook handlers. Keep this path intact because `netlify.toml` deploys functions from here.
- `backend/apps-script/` — Google Apps Script backend source and manifest, separated from frontend code.
- `scripts/` — build validation and regression tests.
- `documentation/` — consolidated project documentation, deployment notes and release history.
- Root configuration files (`netlify.toml`, `package.json`, `.env.example`) remain at the project root because Netlify/npm require them there.

## Deployment notes

1. Deploy the project root to Netlify; do not deploy only `public/`.
2. Deploy the contents of `backend/apps-script/` as the existing Google Apps Script project. Preserve the existing Script Properties, spreadsheet, encryption salt, credentials and deployment identity.
3. Keep `netlify/functions/` in its current path; it is the Netlify Functions source directory, not a duplicate Apps Script backend.
4. Documentation is not required at runtime and is grouped under `documentation/`.
