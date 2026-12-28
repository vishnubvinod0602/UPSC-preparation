# v305 — Netlify build regression fix

The supplied Netlify log showed the v304 build passing 30+ checks before failing at `scripts/test-question-bank-import-v270.mjs:6`. That test still expected package version 1.0.301. Updated the assertion to 1.0.305 and bumped the package version. No question-bank import logic or user data was changed.
