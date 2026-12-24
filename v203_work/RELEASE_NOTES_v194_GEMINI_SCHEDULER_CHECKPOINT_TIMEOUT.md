# v194 — Gemini scheduler checkpoint timeout resilience

- Increased the bounded Apps Script request timeout in the background daily MCQ scheduler from 9 seconds to 20 seconds.
- This addresses transient Google Apps Script / Sheets / Script Properties latency during the `load scheduler checkpoint` stage.
- Kept the scheduler cadence at every five minutes, so a failed invocation is picked up by the next scheduled run.
- No question-bank rows, student attempt records, active bank, Gemini generation logic, or Apps Script backend functions were changed.
- Added a regression test to prevent the old 9-second timeout from being reintroduced.

## Verification boundary

Static regression test and project build checks can verify the configured timeout and preserved schedule. They cannot prove live Apps Script availability or confirm the current saved question count; verify those after deployment using the scheduler admin logs and bank count.
