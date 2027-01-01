# v374 — CSS conflict resolution

## Changes
- Removed the broad v373 dashboard CSS overrides that forced every nested `.grid` into one generic layout and converted every table into a horizontally scrolling block.
- Replaced them with a scoped stylesheet targeting the authenticated workspace shell and top-level panels.
- Preserved semantic table display; horizontal scrolling is applied to table wrappers only.
- Kept custom dashboard grids, chart layouts, admin-specific layouts, theme layers and login styling under their existing owners.
- Added overflow containment for flex/grid children, media, long code and form controls.
- Added responsive spacing without forcing a single column structure on specialised workspaces.
- Added keyboard focus-visible and reduced-motion support.
- Rotated the service-worker cache to v374 and precached the new stylesheet.
- Updated API diagnostic release version to 1.0.374.

## Validation
- `npm run build` passed, including the complete existing regression suite and the new v374 CSS conflict-resolution test.
- Static implementation validation checked 552 project files.
- No live service requests or live deployment were performed.

## Deployment
Deploy the complete project to Netlify. No Google Apps Script change is required for this CSS-only release.
