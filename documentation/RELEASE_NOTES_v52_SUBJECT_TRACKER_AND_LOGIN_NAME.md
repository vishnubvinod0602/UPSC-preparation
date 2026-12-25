# Release v52 — Subject tracker visibility and login greeting

## Fixes
- Restored muted/helper text in the Subject Tracker and enforced readable foreground/background contrast for headings, labels, filters, KPI cards, table headers/cells, inputs, placeholders and status text.
- Added responsive spacing and readable table sizing for narrow screens.
- The login greeting now displays the last saved student display name on the same browser (for example, “Welcome back, Vishnu.”).
- Saving a display name in Settings updates the login greeting immediately and stores only the display label in browser local storage. Loading the verified Telegram profile refreshes that label.
- The login page does not make a private profile request before identity verification; no passkey, session, encrypted study record or authentication flow was changed.

## Validation
- `node scripts/validate-build.mjs` — passed; 109 project files checked.
- `node scripts/verify-calendar-sync-lock.mjs` — passed.
- No live website, Telegram, Netlify or Apps Script requests were made. Production visual confirmation remains necessary after deployment.
