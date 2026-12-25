# v207 — Historical Daily MCQ completion and CSAT notification/prompt fixes

## Fixes
- Daily MCQ attempt and checklist completion now use the selected planner date (`session.day.date`) rather than the wall-clock date. This keeps previous-day completion attached to the correct bank.
- CSAT planner-day completion mirrors to the selected planner date as well.
- The Netlify API no longer rejects `setTelegramDailyMcqCompletion` for historical planner dates. Apps Script continues to validate ISO dates and verified student identity, and stores completion keyed by user + selected date.
- CSAT-ready Telegram notification now reports the implemented 4 comprehension + 2 logical + 2 quantitative + 2 decision-making distribution.
- GS question generation instructions now require explicit, source-supported current-affairs linkage to the relevant GS paper when the planner focus is current affairs, while retaining safeguards against invented facts.
- Service worker cache advanced to v207.

## Verification
- `npm run build` passed after extraction from the release archive.
- Static tests cover historical date-keyed completion and existing bank, CSAT, UI, recovery, and security validations.
- ZIP integrity is checked after packaging.

## Limitations
- No live Netlify, Gemini, Telegram, Apps Script or Google Sheets calls were made.
- The separate five-question CSAT follow-up after a non-CSAT day's GS 40-question bank remains a distinct feature not included in this release.
