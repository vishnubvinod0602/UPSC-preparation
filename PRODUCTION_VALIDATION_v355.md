# Production validation report — v1.0.355

Validation date: 2026-12-30
Runtime used: Node.js v22.16.0, npm 10.9.2

## Passed locally

- `node scripts/validate-build.mjs` — passed; checked 516 project files, JavaScript/Apps Script syntax, environment template and frontend API mappings.
- `node scripts/test-v346-deployment-preflight.mjs` — passed; Node 22 pin, Netlify paths, environment template and critical function entrypoints.
- `npm run build` — completed with exit code 0. The full chained regression suite passed, including all legacy checks and v329–v352 tests.
- ZIP integrity check — passed after packaging.

## Not yet production-certified

- `npm install --package-lock-only --ignore-scripts --no-audit --no-fund` did not complete within the available 300-second window. No `package-lock.json` was produced.
- No `node_modules` directory was present; therefore this run validates the repository's static/regression suite but does not prove a clean third-party dependency install or Netlify's dependency-backed build.
- No live Netlify deploy, Apps Script deployment, Google Sheets authorization, Gemini API call, Telegram delivery, passkey/browser authentication, or two-student end-to-end staging test was performed.
- The environment did not provide the project's production secrets or access to the user's live services. Do not put secrets into this source bundle.

## Required release gate

In a network-enabled Node 22 environment, from this directory:

```bash
npm install --package-lock-only --ignore-scripts --no-audit --no-fund
npm ci
npm run build
```

Commit and deploy the generated `package-lock.json` with the source. Then deploy to a separate staging site and Apps Script version, configure all required environment variables from `ENV.example`, and run the live integration checks before promoting to production. Preserve the existing production spreadsheet and encryption configuration; do not reset data or rotate encryption salts during deployment.

## Scope

This is the consolidated source bundle through v352, with the full local regression suite passing. The v1.0.355 number identifies this validation package; it does not claim new application feature code or live deployment certification.
