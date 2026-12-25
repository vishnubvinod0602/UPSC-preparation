# v127 — CSAT MRI exact section reconciliation

## Implementation corrections
- CSAT MRI save now requires the sum of section attempted counts to equal overall attempted, and the sum of section correct counts to equal overall correct.
- Overall wrong is derived as attempted minus correct; section-wise wrong is derived as section attempted minus section correct. All three totals are compared and included in mismatch feedback.
- A live reconciliation message updates as the overall or section fields change.
- Save is blocked with a clear mismatch message until attempted, correct and wrong totals reconcile exactly.
- Explicit `null` section data is treated as invalid instead of silently converted to zero. Blank fields remain zero for new entries.
- Existing CSAT weighted analytics, section fields, PDF output, GS MRI, RCA checks, Telegram Mini App and calendar integrations are retained.

## Validation
- Build validation and JavaScript / Apps Script syntax checks passed (174 project files).
- MRI RCA parser tests passed.
- CSAT parser, legacy compatibility, weighted analytics and exact reconciliation tests passed, including attempted, correct and wrong mismatch cases.
- Calendar sync lock and exact event manifest static checks passed.
- ZIP integrity checked after packaging.
- No live browser, Netlify, Apps Script, database or Telegram requests were made.
