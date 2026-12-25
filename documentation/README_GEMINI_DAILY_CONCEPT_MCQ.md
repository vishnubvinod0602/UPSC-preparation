# Daily concept MCQ question bank

The daily concept generator builds a shared server-side bank of up to 40 validated questions for each selected 108-day plan date/day/topic. To avoid oversized Gemini responses and reduce timeout risk, the bank is built incrementally in batches of 10 as students request the next batch. The questions are stored in the existing Google Sheets database. Students receive randomized batches of 10, with question indices tracked per verified student so the same student does not receive a question twice from that day's bank. Other students draw their own randomized sequence from the shared bank.

Incorrect answers are still written to the student's private Error Lab. The bank itself is shared study content; answer history and error records remain student-specific.

Gemini credentials and model/fallback configuration remain in Netlify server environment variables only. Deploy the frontend/functions ZIP to Netlify and update the canonical Apps Script backend source at `backend/apps-script/Google_Apps_Script_Backend.gs` in the existing Apps Script project. The backend creates `GEMINI_MCQ_POOL` and `GEMINI_MCQ_CLAIMS` sheets automatically when first used. Preserve all existing Script Properties, database sheets, student records, passkeys, and calendar data; do not run setup/reset functions.

Static tests do not prove live Gemini throughput, Netlify execution-time compatibility, or live Apps Script sheet operations.


## Midnight IST preparation and Telegram notification (v147)

The daily topic bank is prepared by the Netlify scheduled function
`gemini-daily-mcq-scheduler` on a five-minute schedule. It starts on the first
scheduled run after 00:00 Asia/Kolkata, reads that date's published 108-day
plan topic, and generates one validated batch of 10 questions per run until
exactly 40 questions are stored in the shared Apps Script question bank.

Transient Gemini/provider failures are logged only in Netlify function logs.
The scheduler backs off and retries automatically; Gemini errors are not sent
to the Telegram group or Login Bot. After all 40 questions are present, the
scheduler sends one "Daily topic MCQs are available" message through the
existing `TELEGRAM_NOTIFY_BOT_TOKEN` to `TELEGRAM_GROUP_CHAT_ID`. The Apps
Script notification ledger and per-date scheduler checkpoint prevent routine
duplicate announcements.

Students can request randomized batches of 10 only after the full 40-question
bank is ready. The server never generates questions in response to a student's
button press. Students' claims remain independent and non-repeating.

Required existing Netlify variables: `GEMINI_API_KEY`, `GEMINI_MODEL`,
`GEMINI_FALLBACK_MODELS`, `APPS_SCRIPT_URL`, `NETLIFY_API_SECRET`,
`TELEGRAM_NOTIFY_BOT_TOKEN`, and `TELEGRAM_GROUP_CHAT_ID`. Keep Gemini
configuration private in Netlify environment settings; do not add values to
source files. The Apps Script backend adds/uses the existing
`GEMINI_MCQ_POOL`, `GEMINI_MCQ_CLAIMS` sheets plus Script Properties beginning
`GEMINI_MCQ_SCHEDULER_`. Do not reset the database or run setup/reset functions.


## Student anytime access and admin Gemini logs (v148)

Once the daily bank is complete, students may open Daily Topic MCQs at any
time; midnight is only the server-side preparation start, not a student access
or solving window. Students receive 10 questions per batch and see a
"Want more questions?" action after completing the current batch. Claims are
tracked per student so a student does not receive questions already claimed
from that day's bank.

Gemini operational events are persisted in the existing Apps Script database
in the `GEMINI_MCQ_LOGS` sheet. The Admin Command Centre displays the latest
100 events and can refresh up to 200. Entries include IST plan date, event,
status, saved-question count, HTTP status, duration and a sanitized detail.
They do not include API keys, fallback model values, raw prompts or student
identifiers. Only verified administrators can read the log list. Gemini
provider failures remain excluded from Telegram operational alerts.

The log sheet is created automatically on first write; no database reset,
migration or setup function is needed.

## Difficulty-controlled bank and student sets (v149)

Every daily bank is a new versioned pool (difficulty-bank-v3), keyed separately by the India calendar revision date and the selected planner date and is built in
four validated Gemini batches. The final bank must contain exactly 10 Hard,
10 Easy and 20 UPSC-level questions before the readiness notification is sent.
Every generated question must include a validated `difficulty` field. Easy
questions test essential foundations; Hard questions test layered reasoning
and close distinctions; UPSC-level questions follow the style/difficulty
benchmark of the UPSC CSE Prelims 2026 paper without copying its questions.

Student sets are selected server-side, randomized, and non-repeating for each
student. The first three sets contain 5 UPSC-level, 2 Easy and 3 Hard questions.
There is a mathematical constraint in the requested totals: four sets of
3 Hard + 2 Easy + 5 UPSC-level would require 12 Hard, 8 Easy and 20 UPSC-level,
which conflicts with the 40-question bank's 10 Hard, 10 Easy and 20 UPSC-level.
To preserve both the exact bank totals and no-repeat delivery, the fourth set
uses the remaining 5 UPSC-level, 4 Easy and 1 Hard questions. The website shows
the difficulty label on each question and the set mix in its status.

The Telegram availability notification is sent only after the stored bank is
verified to contain exactly 40 questions with the required 10/10/20 difficulty
mix. A failed generation batch is not appended; the scheduled worker retries
and keeps the bank unavailable to students until the full validated bank is
ready. Wrong answers continue to be automatically saved as private unresolved
concept errors in the student's Error Lab.


## v197 question-bank taxonomy
New versioned banks use five balanced categories. Every student batch of 10 contains 2 Easy, 2 Hard, 2 UPSC PYQ Easy, 2 UPSC PYQ Hard and 2 UPSC 2027 Expected Level questions. The complete 40-question bank contains 8 of each category. The v4 pool-key version keeps existing v3 banks and their student claims intact; a v4 bank is activated only after all five category totals validate.

## Shared Daily CSAT Concept bank (v205)

Planner days labelled CSAT MCQ Concept are handled inside the Daily Concept MCQ section through a separate shared 40-question CSAT bank. The complete bank is generated in one Gemini request and contains four 10-question sets; each set has four passage-comprehension questions (two per passage), two logical-reasoning questions, two quantitative-aptitude questions and two decision-making questions. Student requests read the already-generated spreadsheet bank and never call Gemini. Each student can cycle through the four sets repeatedly, with idempotent claims and saved attempt history. The dedicated five-minute CSAT scheduler builds the bank in the background. HTTP 429 responses honour `Retry-After` through a date-scoped Apps Script retry deadline instead of immediately hopping through other models.


### v205 content-length validation
CSAT concept notes are validated at a minimum of 180 words. Each of the two comprehension passages is validated at 180–260 words at both the Netlify generation boundary and the Apps Script shared-bank persistence boundary. The validator counts words rather than characters, so short text cannot pass by padding punctuation or character length.


## One shared Gemini API key for GS and CSAT

Use exactly one server-side Gemini API key: `GEMINI_API_KEY`. Both GS and CSAT generation read this same key. Do not create or configure `GEMINI_CSAT_API_KEY`. GS uses `GEMINI_MODEL`; CSAT uses the optional `GEMINI_CSAT_MODEL` override when set, otherwise it automatically uses `GEMINI_MODEL`. Therefore only `GEMINI_API_KEY` and `GEMINI_MODEL` are required for Gemini configuration. Keep the key in Netlify environment variables only; never add it to frontend files, Apps Script source, or committed files.
