# v71 — Warm Sand Reference Layout

## Design
- Used the uploaded dashboard screenshot as the authenticated dashboard layout reference: top brand/header row, grouped left navigation, compact KPI row, preparation overview, six-test performance trend, key insights, subject-wise accuracy, and recent MRI summary.
- Applied the requested palette consistently:
  - Warm sand `#F2E9E2` — page background
  - Deep plum `#70508F` — primary actions and brand surfaces
  - Soft lavender `#E9E1F3` — navigation and secondary surfaces
  - Coral `#D97862` — highlights
  - Soft saffron `#F7EBD4` — warnings and warm accent surfaces
  - Muted olive `#E9EFDF` — success states
- Kept the existing responsive navigation, page destinations, dashboard data bindings, profile photo flow, MRI tools and authentication logic.
- Aligned the Telegram Mini App visual theme with the same warm palette and updated Telegram Web App header/background chrome colors.

## Telegram Mini App implementation
- Retained the existing Telegram launch signature verification and student-specific API flow.
- Retained personal/shared timer controls, checklist persistence, partner progress, profile display-name settings and dashboard link.
- Changed presentation only; no Apps Script API or data schema change was required for this design release.

## Static verification
- `npm run build` passed: 123 project files checked; JS/Apps Script syntax, environment template and frontend API mappings valid.
- Calendar sync lock static protocol checks passed.
- All three inline scripts in `public/index.html` passed `node --check`.
- Inline script in `public/telegram-mini-app.html` passed `node --check`.
- Duplicate HTML IDs: none on either page.
- Palette token checks and Telegram theme alignment checks passed.
- ZIP integrity passed.

## Not performed
- No live Netlify deployment, Telegram Web App launch/authentication, Apps Script/Google Sheets calls, or physical-device/browser visual testing was performed. Verify the website and Mini App after deployment on desktop and Telegram mobile clients.
