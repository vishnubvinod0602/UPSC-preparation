# New base template integration handover

- `public/index.html` is the supplied new base HTML template and remains the top-level visual shell.
- All original v101 application files, Netlify functions, Apps Script backend, Telegram Mini App, vendor assets, manifest, icons, and deployment configuration are retained.
- The complete original v101 application is preserved at `public/legacy/index.html` and is embedded in each formerly-placeholder navigation feature in the new shell. It can also be opened in a separate tab from the feature workspace header.
- The legacy application continues to call the existing `/ .netlify/functions` endpoints (actual paths remain `/.netlify/functions/...`) and retains its existing data/authentication flows.
- Same-origin framing is enabled so the preserved application can run inside the new template; third-party framing remains blocked by CSP `frame-ancestors 'self'`.
- Build checks were updated to inspect the preserved legacy application for backend helper and calendar-lock protocol requirements, rather than incorrectly expecting those functions in the presentation-only shell.
- Service worker cache version advanced to v5.

## Validation

`npm run build` passes: static implementation validation and calendar sync lock protocol verification. This is static validation only; no live Telegram OAuth, Netlify deployment, Apps Script, Google Sheets, Google Calendar, or device/browser integration test was performed.

## Deployment

Deploy the ZIP root to Netlify. Configure the environment variables listed in `.env.example`, deploy `Google_Apps_Script_Backend.gs` as the Apps Script web app, and complete the existing Telegram/Google Calendar setup described in `DEPLOYMENT_HANDOVER.md` and `GOOGLE_CALENDAR_INTEGRATION_SETUP.md`.
