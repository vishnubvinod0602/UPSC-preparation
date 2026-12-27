# UPSC Study Website v289 — Automatic Telegram checklist plan sync

## Changes
- Telegram daily checklist mirror now accepts 1–366 consecutive plan days instead of exactly 108.
- Publishing or saving the shared master plan automatically refreshes the Telegram daily-plan mirror; JSON import also attempts the sync immediately and reports any sync failure.
- The mirror stores the original daily task list in a new `TaskListJson` column. Existing Telegram daily-plan sheets are upgraded in place by adding the column; existing student completion history is not cleared.
- Telegram Mini App checklist items now come from each published day's `subtopics_and_tasks` and are refreshed during normal progress refreshes.
- Checklist task IDs are stable hashes of each task label and its position for that date, preventing old numeric completion IDs from accidentally marking new imported tasks complete.
- Netlify API and Apps Script validators both accept up to 366 consecutive rows.
- Manual master-plan edits preserve imported task lists for matching dates.
- Service worker cache advanced to v289.

## Deployment
1. Deploy the Netlify site from this release ZIP.
2. Deploy a new version of `backend/apps-script/Google_Apps_Script_Backend.gs` as the Apps Script Web App and ensure Netlify's Apps Script URL points to that deployment.
3. Sign in as the administrator and open/reload the shared master plan. The site automatically republishes the saved plan to the Telegram checklist mirror. For the 144-day plan, confirm the sync acknowledgement in the master-plan status or re-apply the JSON import if a sync warning appears.
4. Reopen the Telegram Mini App. It will load the published day's actual task list; checklist completion remains per student and historical completion records are retained.

## Verification
- `npm run build` passed, including static validation and all existing regression tests.
- Added v289 regression coverage for the Netlify 366-day limit, Apps Script task-list mirror, stable task IDs, automatic sync paths and Mini App rendering.
- The actual 144-day JSON fixture test passed: 144 days, 28 Dec 2026–20 May 2027, and daily tasks preserved.
- ZIP integrity must be checked after packaging.
- No live Netlify, Apps Script, Google Sheets, or Telegram requests were performed by the build.
