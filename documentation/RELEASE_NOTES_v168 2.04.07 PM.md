# UPSC Study Website v168 — Midnight refresh with safe bank handover

## Daily generation schedule
- The scheduler checks the India calendar date on its five-minute schedule. The first run after 00:00 IST starts that date's new question-bank revision.
- The scheduler selects today's plan when present; otherwise it selects the next available published plan.
- Therefore, if 24–27 December have no plan and 28 December is the next available plan, each daily revision from 24 through 28 December is generated against the 28 December plan. From 29 December, the 29 December plan is selected when published.

## Safe question-bank replacement
- New daily revisions are generated in a staging bank keyed by the India revision date and selected planner date.
- Students continue receiving the last fully validated active 40-question bank while the new revision is being prepared.
- The active pointer changes only after the staging bank contains exactly 40 questions with 10 Hard, 10 Easy and 20 UPSC-level questions.
- The previous bank and its student attempt/claim history are retained; activation does not delete or overwrite old rows.
- If generation or validation fails, the active bank is not changed and students continue to receive the previous complete bank.
- Existing deployments without an active pointer safely migrate to the newest complete 40-question bank on the first student claim.

## Verification
- `npm run build` passed, including static implementation validation, JS/Apps Script syntax, inline scripts and all regression suites.
- No live Netlify, Apps Script, Gemini, Google Sheets or Telegram calls were made. Deploy the website and the updated Apps Script backend together to enable the new active-bank handover.
