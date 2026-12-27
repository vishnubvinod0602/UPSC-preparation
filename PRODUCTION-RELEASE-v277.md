# UPSC Study Website v277 — Current Affairs / Planner MCQ Separation

## What changed

- The January 2026 Current Affairs JSON format is accepted as a **Current Affairs-only** question bank.
- The import preview identifies the bank as Current Affairs, retains the source `bankId`, and preserves the source PDF filename, page reference, month, explanation, answer key and four options.
- Imported Current Affairs banks remain available in the shared Question Bank library. They do not set or override daily MCQ subjects.
- Every Daily MCQ request and background GS/CSAT generation job now requires the selected date's authoritative published planner row.
- Daily MCQ subject, focus, phase and plan-day values are taken from that planner row; browser-supplied subject values are not trusted.
- If the selected date has no complete published planner entry, the API stops with a clear error instead of guessing a subject.
- The daily MCQ route and GS scheduler no longer read the Current Affairs daily-bank sheet or return CA-imported questions as the daily planner bank.
- CSAT generation waits for the matching date's planner-based GS bank, not the CA import.
- Dates without a complete published planner entry are blocked rather than silently assigned a Current Affairs fallback subject.
- Existing PYQ import, dashboard layout, encrypted records, student attempt history, and separate CSAT workspace are retained.

## Deployment

1. Replace the repository contents with this v277 project.
2. Deploy the site through Netlify.
3. Deploy `backend/apps-script/Google_Apps_Script_Backend.gs` as a new Apps Script version. This is required for the updated planner-only bank-key validation and Current Affairs source metadata preservation. Keep the existing spreadsheet ID, encryption salt and stored records unchanged. If the deployment URL changes, update the corresponding Netlify environment variable.
4. Sign in as administrator and import the CA JSON in Admin → Question Bank.
5. Select a planner date in Daily MCQ. The API will use that date's published planner subject and focus.

## Safety / compatibility

- No existing question bank or student progress is deleted by this patch.
- CA imports continue to use their dedicated Current Affairs bank and encrypted Question Bank catalogue record.
- Daily MCQ retrieval remains read-only; it does not invoke Gemini on a student request. The independent scheduled generator must publish the 40-question bank for the selected planner date before students can retrieve it.
