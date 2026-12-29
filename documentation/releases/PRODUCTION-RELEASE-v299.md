# UPSC Study Website v299 — checklist persistence and continuous timer

## Fixes
- Telegram checklist `setTelegramChecklist` now updates every historical duplicate row for the same student/date/task, rather than only the first match. This prevents stale checked duplicates from reappearing after unchecking.
- Checklist reads and history counts are deduplicated by task ID.
- Checklist writes flush and verify the intended final state before returning success.
- Website timer display derives elapsed time from the server-returned elapsed baseline plus wall-clock time since receipt. It no longer relies on incrementing a counter once per interval, so browser throttling/backgrounding does not make the display drift or freeze permanently.
- Opening the Study Timer tab reloads both server timer states.
- Telegram Mini App already derives display time from wall-clock delta; that behavior is retained.

## Deployment
1. Deploy the complete ZIP to Netlify.
2. Deploy `backend/apps-script/Google_Apps_Script_Backend.gs` as a new Apps Script version.
3. Reopen the Telegram Mini App and test checking, unchecking, and refreshing a task.
4. Open the website Study Timer, start a timer, leave the tab/background it, return, and confirm it catches up to elapsed server time.

## Verification
- `npm run build` passed, including all existing regression tests and the new v299 checklist/timer tests.
- ZIP integrity checked.
- Live Netlify, Telegram, Google Sheets and Apps Script operations were not performed; production behavior still requires deployment verification.
