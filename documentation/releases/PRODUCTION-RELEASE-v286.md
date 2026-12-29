# UPSC Study Website v286 — MRI Save Error Visibility Fix

## What changed
- MRI validation failures now throw actionable errors into the common save handler instead of only writing a status line and silently returning.
- Every caught MRI validation/backend failure is displayed in the MRI status area and through the site's error popup (when available).
- MRI edit/update failures now propagate to the same visible error handler while keeping the edit form and entered values available for correction.
- Save button lock and disabled state are restored in `finally`, including failed validation, encryption, network and backend responses.
- Success remains gated on the backend's explicit record acknowledgement; a click or request start is never treated as success.
- Existing MRI GS/ART and CSAT validation, RCA rules, record schema, edit handling, local cache refresh and history are retained.

## Validation
- `npm run build` passed, including all existing regression suites and the new v286 MRI error-visibility test.
- No live Netlify or Apps Script requests were made. This is source/build validation, not a live deployment verification.

## Deployment
1. Replace repository files with this release and deploy through Netlify.
2. No Apps Script redeployment is required for this frontend-only change.
3. Hard-refresh the website after deployment.
4. Test one valid GS MRI save, one valid CSAT MRI save, and one deliberately invalid form. The invalid form should show a readable error popup and retain entered values.
