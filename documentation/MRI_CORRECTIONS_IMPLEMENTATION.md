# MRI corrections — implementation notes

- Preserves unsaved Root Cause Analysis question-number entries separately for GS and CSAT when switching paper types.
- Rejects malformed tokens and descending/invalid ranges with an inline error; valid ranges and duplicates are counted uniquely.
- Applies a paper-specific attempted/correct limit: GS 100; CSAT 80. Save validation enforces the limit.
- Hides and disables controls belonging to the inactive GS/CSAT section, while retaining their values for switching back.
- Clears both paper-specific RCA drafts when Clear form is selected.
- Preserves the existing saved `rootCauseAnalysis` object shape (`reason`, `questions`, `count`) and other MRI record fields.

Static checks only; no live deployment, Google Sheets writes, or student-account tests were performed.
