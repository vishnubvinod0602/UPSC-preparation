# v197 — Daily MCQ five-category bank distribution

## New question-bank format
This is a versioned bank format (`difficulty-bank-v4`). Existing published v3 banks and student claims are retained; the new mix starts in a separate bank so old and new question categories are never mixed.

Each 10-question student set:
- 2 Easy
- 2 Hard
- 2 UPSC PYQ Easy
- 2 UPSC PYQ Hard
- 2 UPSC 2027 Expected Level

Each 40-question bank:
- 8 Easy
- 8 Hard
- 8 UPSC PYQ Easy
- 8 UPSC PYQ Hard
- 8 UPSC 2027 Expected Level

## Validation and display
- Gemini prompt and JSON schema now require the new categories.
- Server-side validation enforces exactly two of each category per batch.
- The shared bank is activated only after all five categories reach exactly eight questions.
- Daily MCQ cards show the category labels; attempt history also retains the category.
- Telegram readiness/completion notices describe the new distribution.

## Compatibility
- Existing v3 question banks and saved student attempts are not deleted or rewritten.
- Students continue using the currently published bank until the new v4 bank is complete and activated.
- New banks use a separate versioned pool key to avoid mixing old and new distributions.

## Verification
- `npm run build` passed, including Gemini validation, bank, scheduler, reset, MCQ history and existing website regression tests.
- Static checks only; live Gemini, Netlify and Apps Script/Google Sheets execution was not performed.
