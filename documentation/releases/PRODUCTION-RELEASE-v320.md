# Production release v320 — clean dashboard layout

## Dashboard changes
- Rebalanced the authenticated workspace into a compact top bar, calmer left navigation rail and wider content area.
- Standardised card borders, spacing, typography and colour contrast for a cleaner visual hierarchy.
- Reorganised the dashboard's visual rhythm: welcome/actions, KPI row, preparation/performance overview, insight cards, daily checklist, roadmap and upcoming tests, then the full feature hub.
- Removed the large decorative Parliament image from the dashboard presentation (the existing source element is hidden, not deleted); this gives priority to study data and actions.
- Improved tablet and mobile breakpoints, with a two-column KPI layout and stacked content on narrow screens.
- Preserved existing dashboard IDs, controls, event handlers, data targets, navigation destinations and underlying business logic.

## Release
- Package version: `1.0.320`
- Service-worker cache: `upsc-studio-shell-v320`

## Verification
- `scripts/test-v320-clean-dashboard-layout.mjs` checks the new layout layer, responsive breakpoint, preserved dashboard data targets and cache version.
- Full regression/build, Apps Script syntax, Netlify function syntax and ZIP integrity checks are recorded in the accompanying audit report.
