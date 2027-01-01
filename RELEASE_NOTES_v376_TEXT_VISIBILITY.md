# v376 — Text visibility and contrast safeguards

## Changes
- Added a final, scoped text-visibility stylesheet loaded after the existing dashboard/theme CSS.
- Improved contrast for workspace body text, headings, helper text, links, table headers/cells, form values, placeholders, disabled fields, sidebar navigation, dialogs, notices and chart labels.
- Preserved intentional inverse text on primary buttons, active navigation and known dark dashboard panels.
- Added visible keyboard focus and forced-colors safeguards.
- Rotated the service-worker cache to v376 and precached the new stylesheet.
- Aligned diagnostic release identifiers and updated historical cache/version assertions so the complete regression suite validates the current release.

## Validation
- `npm run build` passed, including static implementation validation and the full regression suite.
- No live service requests or production browser visual tests were performed.
