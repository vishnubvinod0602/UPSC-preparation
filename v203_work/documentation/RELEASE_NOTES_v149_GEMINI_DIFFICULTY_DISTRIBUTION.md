# v149 — Difficulty-controlled Gemini bank and student sets

- Gemini output now requires a validated `difficulty` label: Hard, Easy or UPSC-level.
- The 40-question bank is exactly 10 Hard, 10 Easy and 20 UPSC-level, validated before Telegram notification.
- The scheduler generates four 10-question batches with the exact mix required for the bank totals.
- Student delivery is randomized and non-repeating per student. First three sets are 5 UPSC-level, 2 Easy, 3 Hard; the fourth uses the remaining 5 UPSC-level, 4 Easy, 1 Hard to satisfy the exact bank totals without repeats.
- The question-bank key is versioned so older unlabelled v148 bank rows are not mixed with the new difficulty-controlled bank; existing student records and old sheets are preserved.
- Student UI shows question difficulty and delivered set mix.
- Telegram notification is gated on exact 40-question and 10/10/20 difficulty validation.
- Incorrect answers continue to be automatically logged to the student's private Error Lab.
- Build and regression checks cover difficulty schema, batch allocation, total bank distribution, server-side claims and existing system regressions.
- Live Gemini, Apps Script, Telegram and browser tests were not performed.
