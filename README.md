# UPSC Study Website

Production-oriented UPSC preparation platform with a student dashboard, admin command centre, Gemini-powered question generation, Telegram integration, and Google Apps Script/Sheets persistence.

## Repository layout

```text
.
├── public/                  # Netlify-published website, PWA assets and static templates
│   ├── index.html           # Main application shell
│   ├── telegram-mini-app.html
│   ├── sw.js                # Service worker; cache version must change with releases
│   ├── dashdark/            # Dashboard styles and presentation assets
│   ├── icons/               # PWA and UI icons
│   ├── templates/            # Import/export templates and examples
│   └── vendor/              # Pinned local vendor assets
├── netlify/functions/       # Server-side API, authentication and scheduled workers
├── backend/apps-script/     # Google Apps Script backend and manifest
├── scripts/                 # Static validation and regression tests
├── documentation/           # Setup, architecture, operations and historical notes
│   ├── releases/            # Versioned release notes and audit reports
│   └── design-reference/    # Approved visual references
├── netlify.toml             # Netlify build, routing, headers and schedules
├── package.json             # Build/test commands and pinned direct dependencies
├── ENV.example              # Canonical deployment environment template
└── .env.example             # Identical local-development copy of ENV.example
```

## Local validation

- Node.js 22 or newer is recommended.
- Install dependencies with `npm install` (the project does not commit a generated lockfile in this release; see the release audit for the dependency-lock limitation).
- Run `npm run build` to execute static validation and the complete regression suite.

## Deployment

1. Deploy the **repository root** to Netlify, not only `public/`.
2. Keep `netlify.toml`, `package.json`, `ENV.example`, `public/`, and `netlify/functions/` together.
3. Configure every required environment variable in Netlify from `ENV.example`. Never commit real API keys, Telegram tokens, secrets, or Apps Script credentials.
4. Deploy `backend/apps-script/` to the existing Google Apps Script project while preserving its existing Script Properties, spreadsheet, encryption salt and deployment identity.
5. After deployment, run Admin → System Diagnostics and verify Gemini account rotation, Apps Script, Sheets, Calendar and Telegram against the live deployment.

## Important production boundary

The automated build validates source syntax, configuration contracts, asset references and regression behaviour. It does not prove that external services, credentials, permissions, scheduled invocations or student data isolation are working in the deployed environment. Complete the live smoke-test checklist in `documentation/README_CONSOLIDATED_DEPLOYMENT.md` after deployment.
