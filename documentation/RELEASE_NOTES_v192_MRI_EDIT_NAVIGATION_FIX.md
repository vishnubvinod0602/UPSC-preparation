# v192 — MRI edit navigation fix

## Issue
Selecting **Edit** from MRI history could populate the MRI form while the MRI workspace tab remained hidden. The handler attempted to scroll a hidden tab pane, so students could not see or use the populated edit form when starting from another tab.

## Fix
- Activate the MRI workspace tab with `showTab('mri')` before navigating to the form.
- After the tab is visible, scroll to the MRI form and focus the test-name field.
- Preserve existing GS/ART and CSAT field population, RCA mapping, ownership checks, update endpoint, and save-confirmation behavior.

## Verification
- Added a regression test for tab activation, visible-form scrolling, and focus.
- Run the complete `npm run build` suite before deployment.
- Live Google Apps Script / Netlify edit persistence still requires deployment testing.
