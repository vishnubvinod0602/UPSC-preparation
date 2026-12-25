# Admin Command Centre redesign — v235

## UI changes
- Redesigned admin hero with responsive visual hierarchy.
- Added sticky desktop / compact mobile section navigation.
- Reworked operations overview into four responsive KPI tiles.
- Improved action grouping, status/readout panels, table readability, reset warning styling and security panel presentation.
- Added keyboard focus-visible states and reduced-motion support.
- Existing control IDs, action handlers, API routes and authorization checks are preserved.

## Deployment
1. Back up the current Netlify deployment.
2. Deploy the contents of `v235/` to Netlify.
3. No Apps Script changes are required for this visual-only redesign.
4. Hard refresh the admin page or close/reopen the installed PWA to receive the new service-worker cache.

## Validation
Run `npm run build` from the release root. The build includes all existing regression tests. This is a frontend redesign; it does not change the Drive importer or scan the user's Drive folder.
