# v209 — Correct planner routing and PIB-only current affairs

## Final planner rules
- CSAT planner days: GS bank remains 40 questions and is PIB-only current affairs from 1 January 2026 through the current India date; CSAT bank remains 40 questions in four sets of 10 (4 passage comprehension, 2 logical reasoning, 2 quantitative aptitude, 2 decision-making).
- Non-CSAT planner days: GS bank follows the selected planner subject; CSAT mini bank contains exactly 4 questions (2 passages with 1 question each, 1 logical reasoning, 1 quantitative aptitude).
- The non-CSAT mini practice unlocks only after all 40 GS questions have been submitted and saved. It has a separate completion record, save/retry handling and a 10-minute timer.
- Historical date selector and date-specific progress remain intact.

## PIB sourcing
- Added official PIB English press-release RSS retrieval from `https://www.pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=1`.
- On CSAT planner days only, the GS generator receives PIB release title, date, summary and URL; every question must return an exact source reference.
- Server validation rejects a missing, non-PIB, mismatched or out-of-window source reference. Source links are displayed with the questions and saved in attempt details.
- If the PIB feed does not provide enough dated source material, generation is deferred rather than using another news source or inventing facts.

## Verification
- Added mocked RSS parsing, date filtering, exact PIB provenance and rejection tests.
- Updated CSAT mini-bank tests to the exact 4-question distribution.
- Updated cache version to v209.
- Full build and extracted-archive build results are recorded with the release package.
- No live Gemini, Netlify, Telegram or Apps Script/Sheets calls were made.

## Source coverage note
The implementation filters the official PIB RSS feed to the requested date window. PIB RSS is a recent-release feed, not a complete searchable archive of every release since 1 January 2026; historical coverage beyond items present in the feed is not guaranteed by RSS alone.
