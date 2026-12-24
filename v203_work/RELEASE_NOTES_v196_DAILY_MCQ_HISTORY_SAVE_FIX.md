# v196 — Daily MCQ saved-history reliability

## Fix
- The immutable question-by-question Daily MCQ attempt is now saved before secondary checklist and Telegram completion mirrors.
- Checklist update failures and Telegram mirror failures are isolated and logged; neither can prevent the attempt record from being saved or displayed.
- Every confirmed attempt triggers a strict data refresh and history re-render, including all-correct sets (which previously did not necessarily trigger a refresh).

## Verification
- Added a build regression test for save ordering, isolated mirror failures, and mandatory history refresh.
- Static source checks only; live Netlify, Apps Script, Google Sheets, and browser verification remain necessary.
