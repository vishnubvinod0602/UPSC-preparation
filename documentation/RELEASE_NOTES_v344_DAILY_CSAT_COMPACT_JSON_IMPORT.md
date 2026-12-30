# Release 1.0.344 — Daily CSAT compact JSON import

- Added admin-only preview and validation for the daily JSON schema with `date`, `title`, and `questions`.
- Enforces 10 Basic Numeracy, 3 Logical Reasoning, and 3 Reading Comprehension questions; four distinct options, `correctIndex` 0–3, explanations, and unique stems.
- Extracts the shared passage and links its three questions while preserving the flat question list.
- Adds compact-bank publishing and one-per-student daily retrieval while retaining the existing 40-question CSAT bank path.
- Prevents overwriting a published bank for the same date/context and rejects question stems already used in previously published CSAT banks.
- Extends attempt recovery to the 16-question daily set.

Validation: `npm run build` passed, including the new compact-import regression checks. This is static/local validation; Apps Script deployment and live student retrieval were not exercised.
