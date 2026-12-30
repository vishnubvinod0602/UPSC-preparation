# v1.0.357 — Manual GS import retry/resume fix

## Reported failure
The first manual import had failed during registry activation after saving the 40-question bank. A retry then hit the duplicate-bank guard and could not finish publishing.

## Change
- Manual import now checks whether the existing 40 rows for the exact planner date/revision are complete and match all ten fields of the newly uploaded 40 questions.
- If and only if the existing bank is complete and an exact match, it resumes activation without writing duplicate rows.
- If the existing bank is incomplete or differs from the upload, it refuses to overwrite it and preserves existing questions and claims.
- Keeps the v356 registry date normalization fix.
- Adds a regression test and includes it in `npm run build`.

## Tests
- Static validator: passed (520 project files).
- Deployment preflight: passed.
- v356 date normalization regression: passed.
- v357 idempotent resume regression: passed.
- v351 QBank/claim/issue logging preservation: passed.
- v352 Error Lab preservation: passed.
- ZIP integrity: passed.

## Deployment
Deploy the updated Apps Script backend from `backend/apps-script/Google_Apps_Script_Backend.gs` as a new Apps Script version, and ensure the website uses that deployment. Then retry the same Excel file. No registry, pool, or claim data should be manually deleted.
