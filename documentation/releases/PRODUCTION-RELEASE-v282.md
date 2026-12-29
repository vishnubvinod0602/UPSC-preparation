# UPSC Study Website — Production Release v282

## Current Affairs daily claim allocator hardening

This release fixes the daily Current Affairs claim allocator so a malformed or stale claim cannot produce the generic `insufficient unused questions` HTTP 400 response.

- Batch sizes are normalised to whole integers before selection.
- Existing claim indexes are normalised, including numeric-string values from legacy rows.
- Allocation is based on the set of unique indexes already claimed by the same student for the selected date.
- Exhaustion and inconsistent claims return structured `ready:false` responses with completed/remaining counts; the allocator never falls back to repeated questions.
- A stable request ID continues to return its original claim, provided its stored set is valid and matches the requested batch size.
- Service-worker cache and package version advanced to v282.

## Deployment

1. Replace the GitHub repository contents with this v282 source.
2. Deploy the Apps Script project as a **new version** and update the existing web-app deployment to use that version. This is required because the allocator lives in Apps Script.
3. Deploy the Netlify site from the updated repository.
4. Refresh the site, sign in, and load the daily question banks.

Do not delete `CURRENT_AFFAIRS_CLAIMS`, `CURRENT_AFFAIRS_DAILY`, or the active question bank to work around this error. Those sheets preserve no-repeat history. If the UI reports a remaining count of zero, that date's 40-question allowance for the student is exhausted by design.

## Validation

The build runs the full existing regression suite plus `test-v282-ca-claim-allocation.mjs`. No live Apps Script or Netlify deployment is performed by the build.
