# v216 — CSE Prelims 2027 scope validation and legacy content audit

- Added planner subject/focus classification against the CSE Prelims GS Paper I syllabus.
- Added question-level GS scope validation before generated MCQs can be published.
- Added CSAT question-section validation for Paper II comprehension, reasoning, numeracy and decision-making.
- Preserved the PIB-only rule for GS current-affairs questions and CSAT current-affairs concept notes; CSAT comprehension passages remain PIB-independent.
- Added a read-only, administrator-only `auditCsePrelimsStoredContent` API action. It scans existing shared GS/CSAT banks and reports legacy rows that need review; it never modifies or deletes stored student data.
- Added regression tests for out-of-syllabus planner subjects, off-syllabus GS questions, CSAT section scope and the protected legacy-bank audit.
- Updated service-worker cache to v216.
- Static content checks cover the website shell and Telegram Mini App identity.
