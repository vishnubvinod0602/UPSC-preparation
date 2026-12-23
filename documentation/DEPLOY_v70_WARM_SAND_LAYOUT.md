# Deploy v70

1. Deploy the complete `UPSC-Prelims-Dashboard` folder to the existing Netlify site (or upload the ZIP contents using the existing deployment method).
2. No Apps Script redeployment is required for this visual-only release. Keep the currently deployed Apps Script version and environment variables unchanged.
3. Open the website, sign in, and verify the dashboard, header, grouped navigation, settings/profile photo and MRI pages.
4. Open the Telegram Mini App from its existing Telegram launch button. Verify Telegram authentication, personal/shared timers, checklist updates, partner progress, profile name settings and the dashboard link.
5. Check desktop and mobile widths. If the Telegram Mini App is served from a separate deployment origin, deploy `public/telegram-mini-app.html` and its Netlify functions together with the same site so its API routes remain available.
