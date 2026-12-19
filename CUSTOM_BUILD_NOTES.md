# UPSC Prelims Preparation Studio — v84 Custom Build

This package uses the v84 project implementation supplied by the user, including its frontend, Netlify Functions, Google Apps Script backend source, PWA shell, and deployment configuration.

## Branding changes
- Replaced the v84 reference Ashoka emblem with the exact transparent golden emblem embedded in the previously approved dashboard HTML.
- Replaced the v84 reference Parliament header artwork with the exact Parliament image embedded in the previously approved dashboard HTML.
- Removed the reference-only and unused alternate emblem/Parliament header assets.
- The two approved images are embedded directly in the HTML/CSS as data URIs.

## Validation
- `node scripts/validate-build.mjs` — passed.
- `node scripts/verify-calendar-sync-lock.mjs` — passed.
- No live backend, Telegram, Google Apps Script, Google Sheets, Google Calendar, or authentication operations were performed.

## Deployment
1. Extract this ZIP.
2. Deploy the project root (the folder containing `netlify.toml`, `package.json`, `public/`, and `netlify/functions/`) to Netlify.
3. Configure the required environment variables listed in `ENVIRONMENT_VARIABLES_AND_SECRET_HANDLING.md`.
4. Deploy the Google Apps Script backend source using the deployment instructions in `README_CONSOLIDATED_DEPLOYMENT.md`.
5. Verify the deployed API health endpoint as described in the environment-variable guide.

The app's advanced account, sync, Telegram, passkey, and persistence features depend on the configured external services. The HTML file is the frontend entry point; opening it directly with `file://` does not provide those backend services.
