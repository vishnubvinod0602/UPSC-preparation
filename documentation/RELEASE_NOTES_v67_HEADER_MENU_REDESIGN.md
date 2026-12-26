# v67 — Authenticated Header and Navigation Redesign

## Changes
- Restored a persistent, branded header after authentication instead of hiding the header in the signed-in workspace.
- Added a signed-in account identity chip populated from the authenticated profile response, plus a visible sign-out action.
- Kept the existing signed-in identity panel hidden to avoid duplicate account/sign-out controls.
- Redesigned the desktop menu as a full-height, grouped left navigation panel with clearer active, hover, and icon states.
- Redesigned the mobile menu as a compact menu trigger that opens a slide-in navigation drawer; retained the existing Escape/outside-click close behavior and existing tab handlers.
- Shifted the desktop workspace content alongside the persistent navigation so the menu does not cover dashboard content.
- Preserved all existing navigation destination IDs, handlers, role visibility, login, passkey, and workspace content.

## Apps Script impact
No Apps Script changes are required for this release. The changes are confined to `public/index.html` presentation and the existing frontend identity display. Existing `getTelegramProfile` and `saveTelegramProfile` calls are reused without changing their request/response contract.

## Static verification
- `npm run build` passed, including JavaScript/Apps Script syntax and project API mapping checks.
- All three inline JavaScript blocks passed `node --check`.
- Navigation audit: 19 destinations, 19 unique tab IDs, no missing panes.
- Duplicate HTML IDs: none detected.
- ZIP integrity check passed.

## Not performed
No live Telegram authentication, passkey, Google Apps Script deployment, browser interaction, device-width visual test, or production deployment test was performed. Verify the signed-in header and mobile drawer in the deployed site on desktop and mobile after deployment.
