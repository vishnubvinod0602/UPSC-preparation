# v126 — CSAT MRI section-wise attempted/correct counts

## Changes
- Replaced the three CSAT section accuracy text fields with separate numeric fields for questions attempted and questions correct in Comprehension, Logical Analysis, and Quantitative Aptitude.
- Added live section accuracy feedback and persistent structured values in `csatDiagnostics` (`attempted`, `correct`).
- Updated MRI edit mode to restore structured section counts and retain compatibility with older saved `correct/attempted` strings.
- Updated CSAT PDF/print output to show attempted, correct, and calculated accuracy per section.
- Added a CSAT section accuracy chart and aggregate section totals to MRI dashboard/insights. Aggregation is weighted from total correct / total attempted, not an average of test percentages.
- Validates whole-number counts, correct <= attempted, per-section maximums, and section totals not exceeding the overall CSAT MRI attempted/correct totals.
- GS MRI fields, existing CSAT overall scoring, RCA validation, Telegram Mini App, calendar sync and backend contracts are retained.

## Validation
- Build validation passed (172 project files).
- All inline JavaScript blocks passed `node --check`.
- Calendar sync lock and exact event manifest static checks passed.
- Telegram timer setup syntax passed.
- No live browser, database, Apps Script, Netlify, or Telegram requests were made.
