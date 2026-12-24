# v148 — Anytime student MCQs and admin Gemini logs

- Students can start and resume daily MCQ practice whenever they choose after the daily 40-question bank is ready.
- Added the explicit "Want more questions?" action after each completed 10-question batch; per-student non-repeat claims remain in place.
- Student requests only claim stored questions and do not trigger Gemini generation.
- Added persistent Gemini operational logs in the Apps Script database sheet `GEMINI_MCQ_LOGS`.
- Added an administrator-only Gemini activity table in the Admin Command Centre with refresh and latest 100 entries (up to 200).
- Logs capture generation start/success/retry, HTTP status, saved count, duration, scheduler deferrals, bank completion and student batch requests; no keys, configured model IDs, raw prompts or student identifiers.
- Gemini logs remain private and are not sent to Telegram.
- Build and regression checks passed; live browser, Gemini, Apps Script and Telegram tests were not performed.
