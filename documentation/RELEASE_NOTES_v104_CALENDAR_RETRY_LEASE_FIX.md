# v104 — Calendar deployment audit and retry-lease correction

## Audit result
- Included static implementation validation passes.
- Included calendar sync lock protocol validation passes.
- JavaScript and Apps Script syntax checks pass.
- No live Netlify, Apps Script, or Google Calendar requests were made in this audit.

## Correction from v103
- Every calendar batch request now claims or renews the same sync's lease before checking its batch receipt.
- This specifically supports a retry when the fifth batch was successfully saved and the backend released its five-batch lease, but the HTTP response was lost before the browser received confirmation.
- The backend verifies the original batch fingerprint and returns the prior success without rewriting the batch when the same batch index and payload are retried.
- A conflicting owner still cannot take over an active lease.

## Deployment
1. Deploy the full website package to Netlify.
2. In the existing Google Apps Script project, replace the backend with `Google_Apps_Script_Backend.gs` from this package and create a new deployment version.
3. Keep the existing Web App URL, execution identity, access settings, Script Properties, spreadsheet/database ID, and API secret unchanged.
4. Confirm Netlify environment variables remain configured, especially `APPS_SCRIPT_URL` and `NETLIFY_API_SECRET` (do not put secrets in source files).
5. Test with a small sync first, then the full calendar. Confirm that a lost/retried fifth-batch response does not create duplicates and that final cleanup occurs only after all receipts and event IDs verify.

Do not run any hard reset or delete existing calendar registry rows as part of deployment.
