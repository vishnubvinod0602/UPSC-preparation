# v178 — Daily MCQ invalid batch-position recovery

## Root cause addressed
The Apps Script batch-mix resolver accepts only bank positions 0, 10, 20 and 30. An interrupted or legacy staging bank can leave a non-multiple-of-10 row count, causing the next scheduler save to call the resolver with an invalid position.

## Fix
- Detects staging-bank row counts that are not aligned to a complete 10-question batch.
- Removes only the incomplete trailing rows for that same, not-yet-activated bank key.
- Preserves completed 10-question batches and all other bank keys, including the active student bank.
- Validates question indexes are contiguous and repairs a corrupted tail back to the last complete batch boundary.
- Returns a stale/recovered result so the scheduler discards the current generated batch and retries from the corrected checkpoint.
- Adds regression assertions for interrupted staging bank recovery.

## Validation
`npm run build` passed all project regression tests. No live Apps Script, Google Sheets, Netlify or Gemini calls were made.

## Deployment
Both Netlify and the Apps Script backend must be updated. Deploy the included Apps Script source as a new version; updating Netlify alone will not change the deployed Apps Script code.
