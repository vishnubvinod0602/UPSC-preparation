# v189 — Unlimited practice from the published 40-question bank

## Change
- A verified student can now request 10-question batches repeatedly from the same published 40-question bank without a four-batch lifetime cap.
- Each four-batch cycle presents all 40 bank questions without repetition within that cycle. After the fourth batch, the next request starts a fresh cycle from the same bank.
- Repeated cycles are recorded as separate student claims and score submissions. Other students' claims do not consume this student's availability.
- The shared question bank is read-only during student delivery. Student requests still do not call Gemini or trigger background generation.
- The Daily MCQ interface always offers the next 10-question batch after a submitted set, including after completing the first 40 questions.

## Verification
- `npm run build` passed, including Apps Script and frontend syntax validation, the full regression suite, and updated unlimited-cycle assertions.
- ZIP integrity checked after packaging.
- No live Netlify, Apps Script, Google Sheets, or Telegram requests were made; deployment behavior must be confirmed after publishing.
