# UPSC Study Website v283 — Daily MCQ separation, expanded Current Affairs pool, unrestricted date selection

## Included changes

1. **CSAT is independent of Daily Concept MCQ.** The Daily Concept MCQ endpoint retrieves only the published Current Affairs bank and planner-subject GS bank. It does not retrieve or check the Gemini CSAT bank. CSAT practice remains in its dedicated workspace and keeps its own shared bank and timed-attempt flow.
2. **Current Affairs pool expands beyond 40 questions.** For each selected date, the allocator preserves every existing daily question row and its index, then appends distinct questions from the active administrator-imported JSON bank. A student's earlier claims remain valid; additional questions become available without clearing claims or repeating already claimed questions. The active bank must still contain at least 40 valid questions.
3. **Date picker accepts any date.** Removed planner start/end constraints. If the selected date has a matching GS planner entry, the page loads the planner GS batch; otherwise it loads the imported Current Affairs batch only. A date without a planner entry is not rejected.
4. Updated UI descriptions, quota messaging, cache version and regression tests.

## Validation

- `npm run build` passed.
- Static source validation and all existing regression tests passed, including the new v283 separation/date/pool tests.
- ZIP integrity must be verified after packaging.
- No live Netlify or Apps Script deployment was performed.

## Deployment — both services required

### 1. Netlify

- Replace the repository contents with this release.
- Commit and push the updated files.
- Confirm the Netlify production deploy succeeds.

### 2. Google Apps Script

- Open the Apps Script project connected to the production spreadsheet.
- Replace the backend source with `backend/apps-script/Google_Apps_Script_Backend.gs` from this release.
- Save and create a **new version**.
- Update the existing Web App deployment to use that new version. Keep the existing deployment URL and configured access settings.

### 3. Verify

- Open the site in a fresh browser session or hard-refresh it.
- In Daily Concept MCQ, choose a date outside the 108-day planner and load the bank. It should not be blocked by planner date bounds.
- Choose a planner GS date and confirm the planner-subject GS batch plus imported Current Affairs load.
- Confirm CSAT is started only from the dedicated CSAT workspace; the Daily Concept MCQ route must not show a Gemini CSAT-bank readiness error.
- If a date previously had 40 CA questions, its old question indexes and claims remain in place; distinct questions from the active imported bank are appended to that date's pool.

## Data safety

Do **not** clear `CURRENT_AFFAIRS_CLAIMS`, `CURRENT_AFFAIRS_DAILY`, or the active Current Affairs question bank. Existing claims are preserved to prevent repeats. The new code expands existing date pools in place.
