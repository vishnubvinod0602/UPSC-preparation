# v134 — UPSC study-method and examination-alignment audit

## Corrections
- Corrected the CSAT qualifying benchmark to 33% of 200 = 66 marks throughout the mock analyser, readiness prompts, risk alerts and analytics chart, consistent with the UPSC CSE 2026 notification. The qualifying rule remains separate from GS merit scoring.
- Corrected the 4 April and 11 April 2027 roadmap checkpoints to include both scheduled papers on each date: PTS 22 (GS Comprehensive 01) with PTS 23 (CSAT 05), and PTS 24 (GS Comprehensive 02) with PTS 25 (CSAT 06).
- Removed an unused, stale `PLAN_BLOCKS` schedule fragment that contradicted the active 108-day plan and could mislead future maintenance.
- Removed the unsupported hard-coded 42-hour weekly study target. The dashboard now reports actual study time logged over the last seven days without implying that a fixed number of hours predicts readiness. Overall progress is based on test completion and syllabus milestones, not time spent.
- Added a practical study-cycle guide: source-limited learning, retrieval before rereading, PYQ/MCQ analysis, 1/7/15/30-day spaced revision and sustainable backlog/recovery handling.
- Updated the readiness documentation to match the live eight-component, 100-point weighted index, including MRI performance.

## Validation
- Added automated checks for eight readiness components and weights totaling 100.
- Added checks for the 66-mark CSAT benchmark, 1/7/15/30-day revision intervals and the study-method guide.
- Added checks for all 108 sequential dates and the paired GS/CSAT checkpoints on 4 and 11 April 2027.
- Full build suite, syntax checks, MRI regressions, CSAT reconciliation, calendar lock and event-manifest checks pass.

## Limitations
This remains a source/package validation. It does not connect to live Netlify, Apps Script, Google Sheets, Telegram, Google Calendar or a real iPhone browser. The readiness index is a transparent heuristic, not a prediction of qualifying or rank. Existing records, secrets, passkeys, database contents and calendar events are unchanged.
