# v232 — Authentic PYQ repository and deterministic mock engine

## What this release adds

- A separate `PYQRepositoryV1` sheet; existing `EncryptedRecords`, student records, and the Drive source folder are not rewritten.
- Admin-only, explicitly invoked, read-only Drive folder import.
- Authentic GS full-length mocks (100 questions) and CSAT full-length mocks (80 questions).
- Deterministic evaluation, UPSC-style negative marking, topic breakdown, and per-student attempt ownership.
- A visible PYQ repository/mock panel in the existing PYQ tab.
- No Gemini/AI calls in repository import, mock assembly, scoring, or analytics.

Existing daily GS/CSAT Gemini generators and their shared `GEMINI_API_KEY` configuration are retained unchanged.

## Source format and important limitation

The Drive folder is deliberately **not inspected by this release**. The importer reads only direct child files when an administrator presses **Import from Drive (read-only)**. It supports JSON files whose root is either an array or an object with a `questions` array. Each question must contain:

```json
{
  "id": "GS-2024-001",
  "paper": "GS",
  "year": 2024,
  "subject": "Polity",
  "topic": "Parliament",
  "question": "Question text",
  "options": ["Option A", "Option B", "Option C", "Option D"],
  "answer": "B",
  "explanation": "Optional source-derived explanation",
  "source": "Optional source citation"
}
```

`paper` is `GS` or `CSAT`; `answer` is A/B/C/D. IDs must be unique across the repository. Unsupported files (including PDFs, DOCX and Google Docs) are skipped, not guessed or silently OCR-converted. Convert source material to the schema above only after the owner approves that transformation. This avoids falsely claiming verbatim authenticity.

The importer only reads file metadata and content; it does not rename, move, edit, delete, or share Drive files. It reads direct children only; nested folders are not traversed.

## Deployment

1. Back up the current Netlify deployment and Apps Script project.
2. Replace the Apps Script project source with `backend/apps-script/Google_Apps_Script_Backend.gs` and retain the existing Script Property `NETLIFY_API_SECRET` unchanged. Do **not** run `setupDatabase()`; the new sheets are created lazily by the feature.
3. Deploy a new Apps Script Web App version using the same deployment URL and execution identity used by Netlify. Ensure that identity has **Viewer** access to the configured Drive folder. Do not grant edit access.
4. Deploy this project root to Netlify. Retain existing environment variables, especially `APPS_SCRIPT_URL` (or existing configured alias), `NETLIFY_API_SECRET`, `SESSION_SECRET`, `ALLOWED_TELEGRAM_IDS`, `ADMIN_TELEGRAM_ID`, `GEMINI_API_KEY`, `GEMINI_MODEL`, and Telegram/OIDC variables. No new Gemini key is required.
5. Run `npm ci` and `npm run build` before production deployment.
6. Sign in as the administrator, open PYQ, check repository status, then explicitly choose **Import from Drive (read-only)**. Do not run import until the source folder files are ready in the documented JSON format.
7. Verify the imported count and test one GS and one CSAT mock with a small staging copy of the spreadsheet before enabling student access.

## Data and scoring

- GS: 100 questions, +2 correct, −2/3 incorrect, 0 unattempted; maximum 200.
- CSAT: 80 questions, +2.5 correct, −5/6 incorrect, 0 unattempted; maximum 200.
- Mocks fail closed if the source bank has fewer than the required number of active questions. AI-generated questions are never used as a fallback.
- Attempt records are stored in the separate `PYQMockAttemptsV1` sheet and are owned by the authenticated student.

## Verification

`npm run build` runs the existing project regression suite plus `scripts/test-authentic-pyq-engine.mjs`. These are static/local tests; they do not contact Google Drive, Netlify, Gemini, Telegram, or the live spreadsheet. A production smoke test against the deployed Apps Script and a staging spreadsheet is still required.
