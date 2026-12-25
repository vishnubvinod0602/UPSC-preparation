# v147 — Midnight daily MCQ pre-generation

- Added a Netlify scheduled function that starts daily preparation after 00:00 Asia/Kolkata.
- Generates the shared 40-question topic bank in validated batches of 10 and retries transient provider failures with a persisted backoff checkpoint.
- Students can claim randomized non-repeating batches only after all 40 questions are stored; student requests no longer invoke Gemini.
- Sends one group notification through the existing UPSC study-notification bot only after the full bank is ready.
- Gemini/provider and scheduler errors stay in server logs and are excluded from Telegram error alerts.
- Uses the existing Apps Script database, adds scheduler checkpoint Script Properties, and preserves student data and existing bot roles.
- Static build and regression tests cover scheduler wiring, retry path, 40-question readiness gate, student batch claims, and Telegram isolation.
- Live Gemini, Netlify scheduled execution, Telegram delivery, and Apps Script deployment were not exercised by local build checks.
