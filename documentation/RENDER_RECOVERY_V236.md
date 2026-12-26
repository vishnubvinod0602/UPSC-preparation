# v236 Render Recovery

## Scope
This release adds a narrowly scoped visibility recovery layer for the application shell. It restores the sign-in surface when the browser is unauthenticated and ensures the passkey unlock surface remains visible for an authenticated but locked session. It never unhides the protected workspace for a logged-out visitor.

## Files changed
- `public/index.html`: loads the final recovery stylesheet and runs a small DOM-ready recovery guard.
- `public/dashdark/upsc-v236-render-recovery.css`: establishes the final login/locked/workspace visibility contract.
- `public/sw.js`: advances the shell cache to v236 and precaches the recovery stylesheet.
- `scripts/test-render-recovery-v236.mjs`: verifies the recovery contract and cache invalidation.

## Deploy
Deploy the contents of `v236/` to the existing Netlify site. This is a frontend-only recovery release; do not replace Apps Script, spreadsheet IDs, environment variables, or secrets. After deploy, open the site in a private/incognito window once, then reload the normal browser/PWA. If the PWA retains an old controller, close all installed PWA windows and reopen.

## Security
The recovery code only restores the login page for unauthenticated sessions. It does not reveal `#workspace` or student data. For authenticated sessions marked `study-locked`, it reveals only the passkey unlock card.
