# Google Calendar connection rebuild — deployment checklist

## Files
- `Google_Apps_Script_Backend.gs`: complete Apps Script source to deploy as the new version of the existing web app.
- `netlify/functions/api.mjs`: rebuilt Netlify API proxy and calendar diagnostic routing.
- `netlify/functions/_apps-script-config.mjs`: approved production `/exec` URL and URL validation.

## Important redirect correction
Google Apps Script `ContentService` commonly redirects the response from `script.google.com` to `script.googleusercontent.com`. A POST followed by HTTP 302/303 must be read as a GET at the redirected URL. The prior transport incorrectly resent the POST body after that redirect. This rebuild follows browser-compatible redirect behavior while allowing only Google's two Apps Script hosts.

## Safe deployment
Update the existing Apps Script deployment to a new version without changing its deployment ID. Then deploy the complete Netlify project to the existing Netlify site, preserving all environment variables. Do not run database setup or change the spreadsheet, KDF salt, encrypted records, credentials, or passkey data.

## First check
Visit `/.netlify/functions/api?action=health` on the deployed site. This now performs a real Apps Script `doGet()` probe. A configuration-only success is no longer treated as proof that Apps Script is reachable.
