# UPSC Study Website v334 — GS credential sharing and manual CSAT publishing

## Behaviour changes

- `GEMINI_CSAT_API_KEY` is accepted as an additional independent credential in the shared Gemini account pool. It can therefore be used by GS daily generation after the earlier accounts are unavailable. Duplicate values are de-duplicated.
- Automatic daily CSAT Gemini generation is disabled. The old scheduled function remains as a compatibility endpoint and returns a no-op status without calling Gemini or Apps Script.
- Admin Command Centre → Question Bank now includes **Import externally prepared daily CSAT bank**. An administrator selects the planner date and uploads a complete JSON bank. The server validates the 40-question structure, passage/question distribution, four unique options, answer indices, explanations, passage lengths, question-stem uniqueness and prior-bank uniqueness before publishing to the existing shared CSAT pool.
- Manual CSAT banks may omit PIB source URLs because the questions are prepared externally. Existing generated-bank PIB source validation remains in place.
- Existing student CSAT retrieval, four balanced sets, claims, scores and attempts continue using the existing shared bank.

## Manual CSAT JSON shape

Top-level fields:
- `conceptTitle`
- `currentAffairsConcept` (at least 180 words)
- `passages`: 8 items, each with `text` (180–260 words) and `questions` (2 items)
- `questions`: 24 non-passage items

Each question must have `section`, `stem`, four `options`, integer `correctIndex` (0–3), and `explanation`. Passage-linked questions use `section: "Passage Comprehension"` and the matching `passageIndex`. Non-passage sections must be exactly 8 each: `Logical Reasoning`, `Quantitative Aptitude`, `Decision Making`.

## Deployment

1. Deploy the full project to Netlify from this release.
2. Set `GEMINI_CSAT_API_KEY` in Netlify environment variables if the legacy CSAT credential should be available as another GS account. Keep existing `GEMINI_API_KEY`, `GEMINI_API_KEY_BACKUP`, and `GEMINI_API_KEYS` values.
3. Update and redeploy `backend/apps-script/Google_Apps_Script_Backend.gs` as a new Apps Script Web App version, preserving the existing deployment URL and access policy. This is required for the manual CSAT import action.
4. In Admin Command Centre → Question Bank, select the practice date and upload the prepared CSAT JSON.
5. Verify the published bank using the student CSAT workspace and Admin System Diagnostics.

## Verification limits

The local `npm run build` and regression suite pass. No live Netlify, Apps Script, Gemini, or Google Sheets request was made. npm registry access timed out during lockfile generation; `@google/genai` remains declared in `package.json`, and the existing REST fallback remains available when the SDK is not installed. Install dependencies in a network-enabled build environment and commit a generated lockfile before enforcing reproducible SDK installs.
