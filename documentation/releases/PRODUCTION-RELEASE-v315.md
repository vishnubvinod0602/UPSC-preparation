# UPSC Study Website v315 — Study Timer Logger Reliability

## Behaviour preserved
- Timer sessions are saved only when the student explicitly presses **End**.
- Closing, refreshing, or navigating away does not automatically save a session.
- Pause/resume continues to exclude paused time.

## Corrections
- Timer log sheet is created/repaired safely with validated headers.
- Session writes use the stable session ID as an idempotency key.
- Duplicate End retries do not create duplicate rows.
- The backend flushes and verifies the log row before clearing active timer state.
- If persistence fails, the timer remains available for a retry and the request returns an error.
- Timer API responses now include transition metadata used by the Netlify layer for start/end announcements.

## Verification
- Added `scripts/test-v315-study-timer-logger.mjs`.
- Existing test suite remains in the build chain.
- Live Google Sheets / Telegram delivery still requires deployment-side verification.
