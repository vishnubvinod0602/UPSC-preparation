# MRI form update — automatic RCA counts and paper-specific fields

## Implemented

- RCA question counts are calculated from the question numbers entered in each row; the count is displayed as read-only output.
- Comma, semicolon, whitespace and question-number ranges are supported. Example: `2, 5, 8-10` counts as 5 distinct questions. Duplicate question numbers are counted once.
- GS / ART shows its own self-assessment (content coverage, conceptual clarity, question practice), six RCA reasons, three-round strategy, total time, time management and stress fields.
- CSAT shows its own preparation/practice self-assessment, one Carelessness RCA row, section-wise accuracy, total and comprehension time, time management, stress, easiest-question selection, question-trap assessment and three-round strategy.
- Common fields remain available in both modes: attempted/correct/wrong/score, test details, personal reflection, other reasons, mentor feedback and action plan.
- GS and CSAT round inputs have distinct element IDs and are saved into separate `gsDiagnostics` and `csatDiagnostics` objects.
- The existing `rootCauseAnalysis` record shape (`reason`, `questions`, `count`) is retained for analytics compatibility.

## Validation performed

- `npm run build` passed, including existing calendar sync lock checks.
- Apps Script syntax check passed.
- Both inline frontend scripts passed `node --check`.
- No duplicate literal HTML IDs remain.
- RCA parser tests passed for comma-separated numbers, ranges, duplicate values, question-number prefixes and empty input.

## Reference alignment

- GS / ART fields follow the uploaded *MRI Sheet 2.0*, pages 1–2.
- CSAT fields follow the uploaded *MRI Sheet – CSAT*, page 1.

## Not performed

No live Netlify deployment, Google Apps Script request, database write, or live student-account test was performed. Existing records and credentials were not modified.
