# Release v360 — Daily GS + Current Affairs mix

## Daily planner GS day
- 10 questions from the published planner-subject GS bank (`GEMINI_MCQ_POOL`).
- 5 questions from the active administrator-imported Current Affairs bank.
- Total daily paper: 15 questions.
- GS and Current Affairs remain separately sourced, separately claimed and separately persisted; the student page renders both parts.
- Current Affairs claims remain idempotent and no-repeat for the student/date using the existing CA claim sheet. GS claim behaviour and the 40-question GS bank are unchanged.
- The dedicated CSAT workspace is not called or altered.

## Other date routing
- Planner entries without a GS component (including CSAT-only planner days): 5 Current Affairs questions, no planner GS questions.
- Dates without a planner entry: existing 15-question Current Affairs-only fallback.

## Validation
- Added `scripts/test-v360-daily-gs-plus-ca.mjs` and included it in the build script.
- Static build validation and targeted v360/v279/v283/v284/v359 GS/CA regression tests passed.
- `npm run build` ran the regression chain successfully through the v339 checks, then exceeded the 300-second execution window during the v340 segment. Therefore the complete suite is not certified as completed in this run.
- No live Netlify, Apps Script or Google Sheets deployment was tested.
