# v224 — Single-request 40-question daily GS bank

## Generation flow
- Gemini is now requested to produce the complete 40-question daily GS bank in one successful API generation response.
- The scheduler no longer advances through four Gemini generation batches of 10.
- The Netlify scheduled worker validates the complete response before it is written to the shared Apps Script question pool.
- A failed or incomplete response is not published; the scheduled worker retries the full bank later.
- The request budget and output-token allowance were raised for the larger structured response.

## Student experience
- Students continue to receive 10 questions per set (four sets per daily bank).
- Existing per-student set claims, no-repeat order within a four-set cycle, attempt history, scoring and GS-readiness integration remain in place.

## Categories and difficulty — preserved
The existing five-category taxonomy and proportions are unchanged:
- 8 Easy (category: `Not applicable`)
- 8 Hard (category: `Not applicable`)
- 8 UPSC PYQ EASY (newly authored PYQ-style practice)
- 8 UPSC PYQ HARD (newly authored PYQ-style practice)
- 8 UPSC 2027 EXPECTED LEVEL

The last three categories remain UPSC-level questions (24 total). They are not represented as verbatim official PYQs.

## Uniqueness and historical banks
- Each response is checked for duplicate normalized question stems before save.
- Apps Script checks all previously saved daily banks (excluding only the incomplete staging rows for the exact bank key being replaced) before accepting the new bank.
- Previously published daily banks and their category metadata are retained.
- An incomplete staging bank for the current key is replaced only after the complete new 40-question payload passes validation.

## Deployment
1. Deploy the complete project to Netlify.
2. Replace the Google Apps Script project with `backend/apps-script/Google_Apps_Script_Backend.gs` and deploy a new Web App version.
3. Confirm existing Netlify environment variables remain configured, especially `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_FALLBACK_MODELS`, `APPS_SCRIPT_URL`, and `NETLIFY_API_SECRET`.
4. Trigger or wait for the scheduled `gemini-daily-mcq-scheduler` run. Confirm admin logs show `generation_full_bank` success, 40 saved questions, and a complete bank activation.
5. Confirm student retrieval still serves 10-question sets and the four existing category labels.

No live Netlify or Apps Script deployment is performed by this source-code build.
