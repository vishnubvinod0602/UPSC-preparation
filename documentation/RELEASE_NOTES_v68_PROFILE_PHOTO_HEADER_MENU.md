# v68 — Profile Photo, Authenticated Header and Navigation

## What changed
- Added a profile-photo area to Settings with image selection, local preview, save and remove controls.
- Accepts JPEG, PNG and WebP uploads; crops to a square and resizes to 256 × 256 in the browser, then converts to a compressed JPEG before upload.
- Enforces an 8 MB source-file limit and a compressed payload limit below 31 KB.
- Displays the saved photo in the authenticated header and Settings preview; falls back to the existing avatar marker when no photo is set.
- Saves each photo under a key scoped to the verified Telegram user ID in the existing `AppMeta` sheet. No public Drive link or new third-party image host is used.
- Keeps photo data out of profile lookups that do not request it, avoiding unnecessary image transfer in study-partner/group-summary calls.
- Added an authenticated `saveTelegramProfilePhoto` API action with validation in Netlify and Apps Script.
- Retained the v67 authenticated header and grouped responsive navigation design, including the desktop sidebar and mobile slide-in menu.
- Restored the authenticated profile display name as the first-choice name in MRI PDF output.
- Clears the displayed photo and profile-name state at sign-out/session expiry to prevent cross-account display.

## Apps Script change required
Yes. The backend now reads and writes the profile photo in the existing `AppMeta` sheet. Update `Google_Apps_Script_Backend.gs` in the Apps Script project and deploy a **new web-app version**. No new spreadsheet, Drive folder, public image URL, or new script property is required. Existing spreadsheet setup and encryption settings must remain unchanged; do not run `setupDatabase()` for this update.

## Deployment sequence
1. Update the Apps Script project with the v68 `Google_Apps_Script_Backend.gs` and deploy a new version of the existing web app. Keep its existing execution/access settings and `NETLIFY_API_SECRET` property unchanged.
2. Deploy the v68 website to Netlify. Keep the existing environment variables unchanged.
3. Sign in with each student account, open Settings, upload a photo, save, reload the page, and verify the photo remains on that account. Repeat with the other account to verify isolation; remove the photo once to test removal.
4. Generate a GS/ART MRI and a CSAT MRI PDF while signed in and verify the authenticated display name is shown.

## Static implementation verification
- `npm run build` passed, including JavaScript and Apps Script syntax validation, frontend-to-Netlify action mapping, and calendar-sync lock protocol checks.
- All three inline JavaScript blocks in `public/index.html` passed `node --check`.
- Duplicate HTML IDs: none detected.
- ZIP integrity check passed.

## Not performed
No live Apps Script deployment, Google Sheets write/read, Telegram authentication, browser upload, account-isolation, print-dialog, or production Netlify test was performed. Those checks require deployment and real authenticated accounts.
