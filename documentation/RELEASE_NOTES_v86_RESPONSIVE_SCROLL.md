# v86 — Responsive Browser Layout and Synchronized Scrolling

- Reworked the authenticated workspace to use a shared page-level vertical scroll.
- Removed the sidebar's independent fixed-height scroll container; the sidebar and active dashboard now move together as the page scrolls.
- Kept the header sticky at the top while scrolling.
- Added responsive breakpoints for wide desktop, laptop, tablet, mobile, and short landscape screens.
- Added safe minimum widths, responsive grids, overflow handling for tables/forms, and mobile menu collapse/expand behavior.
- Added resize/orientation handling so the navigation state updates when moving between desktop and mobile layouts.
- Preserved existing dashboard components, branding assets, countdown, feature modules, and application scripts.
- Updated service-worker cache version to v86 so installed PWAs can refresh the UI.

Validation:
- All inline JavaScript blocks pass Node syntax checks.
- Project static implementation validation passes.
- Calendar sync-lock static protocol checks pass.
- No live API, authentication, or third-party service requests were performed.
