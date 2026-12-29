# UPSC Study Website v292 — Source organisation and study-plan PDF export

## Changes
- Added a dedicated `public/assets/js/study-plan-pdf.js` module for study-plan PDF export.
- Added `public/assets/css/study-plan-pdf.css` for print styling.
- Added an **Export study plan as PDF** action to the Study Plan workspace.
- Export reads the currently active shared plan, including imported day-level tasks, subjects, dates, checkpoints and supported plan metadata.
- Export opens a clean print-ready document. In the browser print dialog choose **Save as PDF**.
- Private student completion records are deliberately excluded.
- Added the new assets to the service-worker shell cache and bumped cache version to v292.
- Kept the legacy app entry point and existing runtime asset paths intact to avoid breaking existing features and integrations.

## Source layout
- `public/index.html`: existing application shell and legacy inline runtime (kept in place for compatibility).
- `public/assets/js/`: isolated feature modules, including study-plan PDF export.
- `public/assets/css/`: feature-specific styles, including print styles.
- `public/dashdark/`: existing dashboard and application styles.
- `public/telegram-mini-app.html`: Telegram Mini App.
- `backend/apps-script/`: Google Apps Script backend.
- `scripts/`: build validation and regression tests.
- `documentation/`: project and deployment documentation.

## PDF usage
1. Sign in and open **108-day Study Plan** (the plan displays the currently imported shared schedule).
2. Select **Export study plan as PDF**.
3. In the browser print dialog select **Save as PDF** and save the file.

If the browser blocks the print window, allow pop-ups for the site and retry.

## Verification boundary
Automated build and regression checks validate the export wiring, asset paths, escaping, task rendering hooks and service-worker cache references. A real browser print dialog and production browser/device testing are not executed by the automated build. No live Netlify, Apps Script, Google Sheets or Telegram deployment is performed by this package build.
