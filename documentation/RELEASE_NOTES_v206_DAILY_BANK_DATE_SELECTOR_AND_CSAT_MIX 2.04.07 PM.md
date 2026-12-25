# v206 — Daily bank date selection and revised CSAT bank

## Daily MCQ date selection and backlog
- The Daily MCQ date selector is explicitly labelled for selecting today or a previous planner date.
- The selected date remains the key for its own shared bank, claims, attempts and history. Students can select the previous day and complete that date’s existing 40-question bank the next day.
- The date picker is bounded to the 108-day plan. Switching dates clears a completed visible session while preserving submitted history. An in-progress set is protected from accidental loss.
- Default selection prefers today, then the latest past plan date, then the next scheduled date.

## CSAT shared bank distribution
- CSAT remains a shared 40-question bank delivered as four 10-question sets.
- Each set now contains exactly 2 reading passages with 2 questions per passage (4 comprehension questions), 2 logical reasoning, 2 quantitative aptitude and 2 decision-making questions.
- Gemini generation validation and Apps Script shared-bank persistence validation enforce the same distribution.
- Passage question rendering supports two questions per passage.
- CSAT bank namespace advanced to v2 so old 2+5+3 banks cannot be mistaken for the new distribution. Existing old bank records remain intact but new v2 banks are generated separately.

## GS bank preservation
- GS 40-question bank and its five-category mix are preserved.
- Daily MCQ date-specific retrieval and existing student claims remain unchanged.

## Verification
- `npm run build` passed after updating validation fixtures and regression checks.
- Static build checks cover frontend syntax, Apps Script syntax, CSAT generator distribution, Apps Script pool validation, bank routing, retry/backoff, GS bank categories, date selector, and existing dashboard regression tests.
- No live Gemini, Netlify, Google Sheets or Apps Script calls were performed. Deploy the full ZIP and the updated Apps Script as a new web-app version to activate the new CSAT distribution.
