# v208 — Daily GS-day CSAT follow-up

## Behaviour
- The daily CSAT scheduler now prepares the shared CSAT bank for every selected planner date, including non-CSAT GS dates.
- CSAT planner dates retain the shared 40-question bank: four sets of 10, each with 4 passage comprehension, 2 logical reasoning, 2 quantitative aptitude and 2 decision-making questions.
- Non-CSAT planner dates unlock a separate 5-question CSAT follow-up only after the learner completes and saves all 40 GS Daily MCQs for that selected date.
- The follow-up selects one question from each of two passages, two logical-reasoning questions and one quantitative-aptitude question from the shared CSAT set. It has a 15-minute timer.
- Follow-up attempts are saved as CSAT records and completion is separately mirrored as `dailyGsCsatFollowup`, without overwriting GS checklist completion.
- Five-question and ten-question CSAT attempts both support session refresh recovery and retryable persistence.
- Follow-up unlock is hidden after the date-specific completion record is saved.

## Verification
- Added `scripts/test-daily-gs-csat-followup.mjs` to the full build.
- `npm run build` passed, including all existing regressions and the new five-question follow-up checks.
- Service worker cache advanced to `upsc-studio-shell-v208`.
- No live Gemini, Netlify, Telegram or Google Sheets requests were made.

## Operational note
The scheduler now prepares a CSAT bank for GS planner days as well as CSAT planner days. This increases scheduled Gemini usage on GS days. Existing 429 retry-after handling remains active; if Gemini quota is exhausted, the bank remains pending until a later scheduled retry.
