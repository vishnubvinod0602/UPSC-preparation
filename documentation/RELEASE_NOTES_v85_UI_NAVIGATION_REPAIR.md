# v85 — UI and Navigation Repair

## Dashboard shell
- Removed conflicting legacy page padding from the authenticated workspace.
- Re-established a single responsive grid for the top header, left navigation and active content panel.
- Kept the approved navy header/sidebar, pale-blue canvas, gold emblem, Parliament image, and live Prelims countdown.
- Standardised content widths, card overflow, tables, forms, and responsive breakpoints.

## Navigation
- Reorganised the sidebar into Plan & Learn, Practice & Review, Analyse & Track, and Account & Administration.
- Exposed all 22 existing workspace sections through their existing `showTab` destinations.
- Added links for Daily Study Log, Study Timer, Subject Tracker, GS/CSAT mock analysers, Error Lab, CSAT Daily Practice, PYQs, Revision Planner, Calendar, Weekly Report, Records and Admin.
- Preserved the existing admin visibility and authorization check.
- Added a compact expandable navigation panel for tablet and mobile layouts.

## Validation
- All 22 navigation destinations map to existing workspace sections.
- All inline JavaScript blocks pass Node syntax checks.
- `scripts/validate-build.mjs` passes.
- `scripts/verify-calendar-sync-lock.mjs` passes.

External integrations and live authentication were not exercised as part of static validation.
