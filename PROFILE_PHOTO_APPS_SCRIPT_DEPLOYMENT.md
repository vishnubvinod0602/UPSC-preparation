# Profile photo backend deployment note

The v68 profile photo feature requires the matching Apps Script backend update.

- Replace/update the existing `Google_Apps_Script_Backend.gs` source with the v68 version.
- Deploy a new version of the existing web app deployment.
- Keep the current spreadsheet ID, `NETLIFY_API_SECRET`, deployment access policy, and Netlify `APPS_SCRIPT_URL` configuration unchanged.
- The feature stores a small JPEG data URL in the existing `AppMeta` sheet under a Telegram-user-specific key. It does not require Drive access or a new OAuth scope.
- Do not run `setupDatabase()`, rotate `KDF_SALT`, or modify the encrypted-records sheet as part of this change.
- Deploy the matching website build to Netlify after the Apps Script version is available.

Test photo upload, persistence after reload, removal, and isolation between both authorised student accounts. The frontend and backend must be deployed together; a website-only deployment will show a save error against the old backend.
