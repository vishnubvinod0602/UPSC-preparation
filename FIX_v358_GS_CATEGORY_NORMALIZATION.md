# v1.0.358 — Daily GS category normalization and diagnostic fix

## Reported failure
Student retrieval continued to fail at the final five-category distribution assertion after v357.

## Changes
- Added canonical category normalization (Unicode NFKC, trim, uppercase, collapse internal whitespace).
- Applied it consistently to bank completeness statistics, student-set candidate selection, new-set distribution checks, and idempotent claim validation.
- Preserved the canonical five-category allocation: exactly two questions from each category.
- Replaced the opaque distribution error with aggregate category counts, so a future failure identifies the observed mix without exposing question text or student data.
- Preserved the v356 registry date normalization and v357 category-derived mix fix.
- Added the v358 regression test to the build chain.

## Tests run
- Static validator — passed (522 project files).
- Deployment preflight — passed.
- v356 registry date normalization — passed.
- v357 category-derived difficulty mix — passed.
- v358 category normalization — passed.
- v351 QBank and claim preservation — passed.
- v352 Error Lab preservation — passed.
- ZIP integrity — passed.

## Deployment note
The change is in the Apps Script backend. Deploy the v358 backend source as a new Apps Script Web App version and ensure the website is configured to call that exact deployment. The prior v357 source may still emit the same generic error because its check did not normalize category strings. Live student retrieval has not been verified from this environment.

Do not delete the bank, registry or claims sheets. The enhanced error will include only aggregate category counts if the problem persists.
