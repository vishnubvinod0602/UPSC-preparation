# UPSC Preparation Studio — PWA and Hosting

This release adds Progressive Web App support to the existing Netlify application.

## What is included
- `public/manifest.webmanifest`: app name, icons, standalone display and theme.
- `public/sw.js`: service worker for the static app shell.
- `public/icons/`: SVG and PNG app icons, including a maskable icon.
- Install button: Android/desktop browser install prompt where supported; iOS Add to Home Screen instructions.
- Netlify headers: service worker and manifest are revalidated so updates can be received.

## Deploy / host the web app
1. Keep the complete `UPSC-Prelims-Dashboard` folder structure.
2. Sign in to the Netlify account that owns the existing dashboard site.
3. Open the existing site and deploy this folder as the new production deploy, or connect the repository and deploy its latest commit.
4. Keep the existing Netlify environment variables, Functions configuration, Apps Script deployment URL, Telegram configuration and Google Sheets configuration unchanged.
5. Confirm the site uses HTTPS and that Netlify Functions are deployed from `netlify/functions`.
6. Open the HTTPS site and check `/manifest.webmanifest` and `/sw.js` load successfully.

A public hosted URL cannot be created from this source package alone: deployment requires the site owner's Netlify account and existing environment configuration. Do not create a new site unless you are prepared to copy all required environment variables and backend configuration.

## Install on devices
- Android / desktop Chromium browsers: open the HTTPS site and use the **Install app** button or the browser's Install option.
- iPhone / iPad: open the HTTPS site in Safari → Share → Add to Home Screen → Add.

## Offline and security behaviour
- The service worker caches only the static app shell and app icons.
- Authentication, API requests, Netlify Functions, private student records and shared records are never cached by the service worker.
- The app may open its shell while offline, but sign-in, saving, syncing, timers that depend on server persistence, and analytics requiring records need an internet connection.
- This intentionally avoids storing private UPSC records or credentials in an offline cache.

## Updating the app
Deploy a new version. The browser revalidates the service worker; the new worker activates and removes the previous `upsc-studio-shell-*` cache. If a device continues showing an old version, close all installed app windows and reopen it, or clear the site's browser cache.

## Validation boundary
Static source validation does not prove device installation or hosting. Test installation, launch, sign-in, API calls, Telegram callbacks and two-student data access on a Netlify deploy preview before replacing production.
