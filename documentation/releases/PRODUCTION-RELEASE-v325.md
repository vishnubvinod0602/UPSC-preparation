# UPSC Study Website v325 — System Diagnostics visibility fix

## Root cause
The live System Diagnostics panel was located inside the Communications feature view. The Admin dashboard's Diagnostics view only contained encryption/storage migration checks, so opening Security Diagnostics did not display the general System Diagnostics panel.

## Fix
- Moved the existing System Diagnostics panel into the dedicated Diagnostics feature view.
- Added a separate, clearly labelled **System Diagnostics** tile to the Admin Dashboard.
- Mapped the tile to the Diagnostics view.
- Kept Encryption Migration / Security Diagnostics controls in the same view, separately labelled.
- Preserved the existing diagnostic runner and API calls.
- Added regression coverage to prevent the panel being moved back into Communications.
- Updated package and service-worker version to 1.0.325 / v325.

## Verification
Run `npm run build`. The new `test-v325-system-diagnostics-placement.mjs` asserts that the panel is inside the Diagnostics view and the dashboard tile routes to it.
