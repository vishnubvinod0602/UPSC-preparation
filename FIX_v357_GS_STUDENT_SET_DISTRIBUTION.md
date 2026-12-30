# v1.0.357 — Daily GS student set distribution fix

## Reported issue
Student retrieval failed with: `The selected student set failed the exact five-category distribution check. No claim was saved.`

## Root cause addressed
The student-set selector correctly selects two questions from each of the five `upscCategory` values. However, its final difficulty-count assertion was calculated from the separate `difficulty` field. Imported/model workbooks may use different difficulty labels, so a valid five-category set could fail the unrelated difficulty assertion.

## Change
- Derive the three aggregate difficulty buckets from the canonical five-category field:
  - `EASY` -> `Easy`
  - `HARD` -> `Hard`
  - `UPSC PYQ EASY`, `UPSC PYQ HARD`, `UPSC 2027 EXPECTED LEVEL` -> `UPSC-level`
- Apply the same normalization to newly selected sets and idempotent retry validation.
- Preserve the exact five-category requirement: two questions per category.
- Claims are still written only after all validation passes. Existing claims and bank rows are not reset or rewritten.
- The v356 registry date-normalization fix is retained.

## Tests run
- Static validation — passed (520 project files).
- Deployment preflight — passed.
- v356 registry date normalization regression — passed.
- v357 category-derived student set regression — passed.
- v351 QBank/activation/student-claim/central-logging preservation — passed.
- v352 Error Lab preservation — passed.
- ZIP integrity — passed.

## Deployment
Deploy the updated `backend/apps-script/Google_Apps_Script_Backend.gs` as a new Apps Script Web App version. Ensure the website's Apps Script endpoint points to that new deployment. Then retry student retrieval. No question-bank or student-claim deletion is required.

Live Apps Script verification is still required. Do not reset production data or change encryption configuration.
