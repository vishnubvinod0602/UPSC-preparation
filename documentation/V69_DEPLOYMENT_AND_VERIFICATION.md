# v69 Deployment and Verification Notes

1. Deploy the website files to the existing Netlify site.
2. Keep existing Netlify environment variables and Apps Script deployment settings unchanged.
3. Update the Telegram Mini App deployment to serve the included `public/telegram-mini-app.html` (or the existing route that serves it).
4. In Telegram, open the Mini App and verify launch, back button, theme, forms, save actions and navigation.
5. On the website, verify sign-in, passkey unlock, grouped navigation, profile photo, MRI PDF generation, dashboard cards and mobile sidebar.
6. Confirm both student accounts continue to see only their permitted records.

This release changes presentation only; it does not require a new Apps Script deployment. The v68 Apps Script update remains required if it has not already been deployed.
