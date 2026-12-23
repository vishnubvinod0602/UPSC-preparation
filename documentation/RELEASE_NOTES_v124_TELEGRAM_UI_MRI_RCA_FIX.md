# v124 — Telegram Mini App UI refresh and MRI RCA edit/mapping fix

## Telegram Mini App
- Added a cohesive responsive visual layer with refined hero, cards, timers, checklist, progress, settings, focus states and reduced-motion support.
- Kept existing Mini App HTML IDs, authentication, API calls, timer behaviour, schedule/activity views, checklist persistence and partner progress logic intact.

## MRI edit fix
- Fixed stale RCA form values overwriting the saved RCA draft during edit initialization.
- RCA fields are now restored by their saved reason, not by array position; legacy entries without a reason and unrecognised reasons are retained under Miscellaneous rather than silently disappearing.
- The edit form is rebuilt without capturing stale values from the previously displayed form.

## RCA mapping validation
- Before saving, the total RCA question count must equal `attempted - correct` (the MRI incorrect-answer count).
- Every incorrect question must be mapped exactly once; repeated question numbers across reasons are rejected.
- Invalid question syntax is rejected with a field-specific message.
- Mismatch message: “Questions were not properly mapped in Root Cause Analysis”, with incorrect count and mapped count shown.

## Validation
- Build/static validator and syntax checks passed.
- ZIP integrity checked.
- No live Telegram, Netlify, or browser session was available; deployment-side UI and API behaviour still requires a live smoke test.
