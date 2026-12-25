# v152 — Telegram notification after Gemini question-bank completion

- The background daily MCQ scheduler sends a Telegram group completion message only after the shared bank has been re-read from the database and verified to contain all 40 questions in the required distribution: 10 Hard, 10 Easy and 20 UPSC-level.
- The message identifies the date, study-plan day, subject and focus, verified saved count, and difficulty distribution.
- Notification delivery uses `TELEGRAM_NOTIFY_BOT_TOKEN` and `TELEGRAM_GROUP_CHAT_ID`; the login bot token is not used.
- Notification claims are persisted to prevent duplicate group messages. If Telegram delivery fails, the scheduled scheduler invocation can reclaim the notification and retry.
- Gemini/API errors and private operational diagnostics are not posted to the Telegram group.
- Static build and regression tests passed. Live Gemini generation, Apps Script persistence, Netlify scheduling and Telegram delivery must still be verified after deployment.
