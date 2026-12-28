# v304 — Telegram checklist save verification fix

- `setTelegramChecklist` now validates the date before reading the plan.
- Extends lock wait to 20 seconds.
- Upserts intended state across existing duplicate composite keys without deleting progress rows during a save.
- Verifies the exact user/date/task composite key on read-back, normalizes boolean TRUE representations, and retries read-back three times after flush.
- Returns the completed task list only after the write is verified.
- Does not delete student progress, alter question banks, or modify claims.

Deploy both Apps Script and Netlify. No live request was made and the reported request ID cannot be replayed from this export.
