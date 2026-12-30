# v332 – Netlify build version assertion fix

- Updated the package version to 1.0.332.
- Updated historical regression tests that incorrectly pinned the package version to 1.0.330 or 1.0.331. These tests now validate the current release version instead of blocking subsequent releases.
- No application feature behavior or data schema was changed for this build fix.
- Validation: `npm run build` completed successfully in the local Node environment, including the complete chained regression suite, Gemini SDK/cache static checks, and missing-SDK fallback regression.
- Live Netlify deployment and live Gemini API/cache behavior still require deployment-side verification.
