# v210 — Explicit planner routing, separate CSAT bank modes, and PIB archive coverage

## Planner routing
- Added a shared explicit subject classifier. Only recognized CSAT subject labels activate the CSAT planner-day route; mentions of CSAT in a focus, phase, or mixed GS subject do not.
- GS question bank remains 40 questions on every planner day. On CSAT planner days it is restricted to PIB source records; on non-CSAT days it follows the selected GS planner subject.

## CSAT bank modes
- CSAT planner days retain four shared 10-question sets (40 questions total): 4 passage comprehension, 2 logical reasoning, 2 quantitative aptitude, and 2 decision-making per set.
- Non-CSAT planner days now prepare a separate single shared mini bank and validate exactly four delivered questions: two passages with one question each, one logical reasoning, and one quantitative aptitude.
- Full and mini banks use separate versioned Apps Script pool keys, claims and retrieval modes. Mini mode requires one shared bank record rather than four full sets.
- The browser validates the exact four-question mini schema rather than extracting four questions from a 10-question set.
- Non-CSAT CSAT generation is limited to one shared mini-bank generation instead of four 10-question generation batches.

## PIB source retrieval
- Replaced recent-RSS-only retrieval with monthly official PIB All Press Releases archive requests across January 2026 through the current month.
- Release titles, official PIB URLs and publication dates are parsed and filtered to the requested date window. The sample is date-spread across the archive results.
- Generation remains fail-closed if the official archive returns too few usable releases; no other news source is substituted.

## Verification
- Added exact-subject planner routing tests, full/mini pool schema checks, a dedicated four-question CSAT mini validator, and monthly PIB archive parsing/date-window tests.
- Advanced the service-worker shell cache to v210.
