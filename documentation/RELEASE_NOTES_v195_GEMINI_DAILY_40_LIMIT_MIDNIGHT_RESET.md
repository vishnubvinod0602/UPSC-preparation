# v195 — Gemini daily 40-question limit and midnight reset

## Behaviour
- Automatic Gemini generation is capped at 40 shared questions for each India Standard Time (Asia/Kolkata) calendar date.
- Once the shared bank reaches 40, the scheduler records a stop event and does not call Gemini again for that date.
- A new IST date creates a fresh scheduler checkpoint and a new pool revision key, so the next daily bank starts at midnight IST.
- Netlify retains its five-minute scheduled invocation cadence. The 18:30 UTC tick aligns with 00:00 IST; subsequent ticks provide retries if Gemini, Netlify, Apps Script, or Sheets are temporarily unavailable.
- Existing bank history and student attempt records are not deleted. The previous active bank remains available until the new day's bank is fully validated and activated.

## Verification
- Added a build test for the IST date key, new daily pool revision, 40-question generation guard, Apps Script append cap, and five-minute retry schedule.
- This is a source/build verification; it does not prove live Netlify cron, Apps Script, Gemini, or Google Sheets execution. Deploy the ZIP and verify the scheduler event log after midnight IST.
