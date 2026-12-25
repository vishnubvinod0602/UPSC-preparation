# UPSC Prelims Studio v224 — Production deployment

## What changed
- One successful Gemini generation response now creates all 40 daily GS MCQs.
- The student-facing experience is unchanged: 10 questions per set, four sets per 40-question bank.
- The existing five-category taxonomy and exact 8/8/8/8/8 distribution are preserved.
- The server rejects duplicate normalized question stems against all historical saved daily banks before saving.
- Existing published banks are retained; only incomplete staging rows for the exact bank key being regenerated may be replaced after full validation.

## Netlify deployment
1. Extract this ZIP.
2. Deploy the `v223` project root (the folder containing `netlify.toml`, `package.json`, `public/` and `netlify/functions/`) to the existing Netlify site.
3. Preserve the existing Netlify environment variables. Confirm at minimum: `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_FALLBACK_MODELS` (if used), `APPS_SCRIPT_URL`, and `NETLIFY_API_SECRET`.
4. Do not create a second scheduled function. The existing `gemini-daily-mcq-scheduler` remains scheduled every five minutes and will generate the complete bank in one successful request.

## Google Apps Script deployment
1. Open the existing Apps Script project attached to the current spreadsheet.
2. Replace the backend source with `backend/apps-script/Google_Apps_Script_Backend.gs` from this package.
3. Preserve the existing Script Properties, especially `NETLIFY_API_SECRET`; do not run database setup or clear any sheets.
4. Deploy > Manage deployments > Edit the existing Web App deployment > select **New version** > Deploy.
5. Confirm `APPS_SCRIPT_URL` in Netlify still points to the deployed Web App URL.

## Verification
1. Wait for the next `gemini-daily-mcq-scheduler` invocation or invoke the existing scheduler endpoint using the established admin workflow.
2. In the Admin Gemini Logs, confirm a `generation_full_bank` success event and `questionsSaved: 40`.
3. Confirm bank activation reports 40 questions with: Easy 8, Hard 8, UPSC PYQ EASY 8, UPSC PYQ HARD 8, UPSC 2027 EXPECTED LEVEL 8.
4. Sign in as a student and verify that four sets of 10 are available and each set retains the five-category mix (2 questions per category).
5. Verify historical question banks are still present and that repeated question stems are rejected.

## Operational note
A single 40-question structured response is larger than the old 10-question generation response. If Gemini times out, returns an incomplete response, or hits provider capacity, the bank is not published; the scheduled worker retries the complete 40-question generation later. No partial bank is exposed to students.

The local build and regression suite passed. This package has not been deployed to the live Netlify or Google Apps Script accounts.
