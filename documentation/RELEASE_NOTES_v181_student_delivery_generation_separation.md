# v181 — Separate student delivery from question generation

## Changes
- Student `generateDailyConceptMcqs` requests now only read/claim a validated set from the published bank. They no longer invoke the background Gemini preparation endpoint or report `generationTriggered`.
- Apps Script student claims prefer the scheduler-published active bank when its planner date, day, subject and focus match the request. This preserves the last complete bank while a newer calendar-date revision is being prepared, without crossing into a different planner row.
- Student progress remains keyed to the selected bank and verified Telegram student ID.
- Fixed a post-save reference error in `saveGeminiMcqPool_` (`existingRows` was undefined); saved-bank difficulty totals now use the existing matched rows plus the new batch.
- Added regression checks for independent student delivery, active-bank matching, and the save-path correction.

## Deployment
Deploy the Netlify site/functions and update/deploy `backend/apps-script/Google_Apps_Script_Backend.gs` in Apps Script. No sheet reset or question deletion is required.

## Verification limits
Build and static regression tests verify code structure and syntax. They do not connect to the live Google Sheet, Apps Script deployment, Telegram accounts, or Netlify production environment. After deployment, confirm a fresh student receives Set 1 from the active 40-question bank and that a second student has independent progress.
