# Release v140 — Gemini fail-safe, quota integrity and separate MCQ menu

- Moved Daily Concept MCQ into its own workspace menu item; it continues to derive topics from the selected 108-day plan date.
- Changed quota accounting to token-based reservation, commit-on-success and release-on-failure. A request counts only after a complete validated set is generated.
- Retry temporary Gemini overload/network failures up to two times with exponential backoff and jitter.
- Added optional `GEMINI_FALLBACK_MODELS` for up to two comma-separated fallback model IDs. Fallback is attempted only after the primary model fails; all attempts share one reservation.
- If all configured models fail, the student sees a popup explaining that no Gemini model is available and that the daily quota was not used.
- Existing students, records, encryption, database, timers, Telegram bots and calendar data are unchanged.

## Deployment
Deploy the ZIP to Netlify. Add `GEMINI_FALLBACK_MODELS` only with model IDs that have been confirmed as enabled and quota-eligible in the same Google AI Studio project. Update the canonical Apps Script backend in the existing deployment and deploy a new version without changing its URL or clearing Script Properties.

Static build/regression checks do not constitute live Gemini, Apps Script or browser testing.
