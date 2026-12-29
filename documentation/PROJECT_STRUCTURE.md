# Project structure

The repository uses conventional deployment-safe boundaries:

- `public/` contains the Netlify-published web app, dashboard assets, PWA files and templates.
- `netlify/functions/` contains server-side API endpoints, authentication handlers and scheduled jobs. Keep this path unchanged because `netlify.toml` references it.
- `backend/apps-script/` contains the Google Apps Script backend and manifest.
- `scripts/` contains static build validation and regression tests.
- `documentation/` contains setup, architecture, operational guides and design references. Historical version notes and audit reports are grouped under `documentation/releases/`.
- `netlify.toml`, `package.json`, `ENV.example` and `.env.example` remain at the project root because the deployment/build configuration expects root-level files.

## Deployment invariants

1. Deploy the repository root to Netlify, not only `public/`.
2. Keep `public/` as the publish directory and `netlify/functions/` as the functions directory.
3. Deploy `backend/apps-script/` to the existing Apps Script project without replacing its Script Properties, spreadsheet, encryption salt or deployment identity.
4. Keep secrets out of source control; configure them in Netlify environment variables and Apps Script properties.
