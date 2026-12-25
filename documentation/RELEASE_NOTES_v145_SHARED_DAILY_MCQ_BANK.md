# v145 — Shared daily concept MCQ bank

- The daily topic generator now builds a bank of up to 40 questions incrementally in four 10-question batches for each 108-day plan date/day/topic and stores the validated questions in the existing Google Sheets database through the canonical Apps Script backend.
- Students receive randomized batches of 10. The Apps Script claim ledger records question indices per verified student and pool key, preventing repeats for that student while allowing different students to receive different randomized questions.
- The MCQ screen offers the next 10-question batch after the current batch is completed. Incorrect answers continue to be saved to each student's private Error Lab.
- Gemini model configuration remains server-side in Netlify. Existing user records, calendar data, Telegram bots, passkeys and other backend data are not reset.
- Deploy the updated Netlify ZIP and separately update the existing Apps Script deployment using `backend/apps-script/Google_Apps_Script_Backend.gs`. The two new sheets (`GEMINI_MCQ_POOL` and `GEMINI_MCQ_CLAIMS`) are created automatically on first use; do not run database reset/setup functions.
- Static build and regression checks passed. Live Gemini, Netlify, Apps Script and browser tests were not performed.
