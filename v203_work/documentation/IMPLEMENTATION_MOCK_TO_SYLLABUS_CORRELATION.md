# Phase 2 — Mock-to-syllabus correlation

Implemented in `timer-work/UPSC-preparation/public/index.html` under Insights. The panel reads the authenticated student's own GS mock records and matches comma-, semicolon-, pipe-, or line-separated entries in the mock analyser's existing `weak` field against topic names in the shared master syllabus and the student's own daily progress, error, and revision records.

- Matching is exact after case, punctuation, and diacritic normalization.
- A topic name shared by multiple subjects is treated as ambiguous rather than assigned to the wrong subject.
- Unmatched and ambiguous entries are displayed with the reason; no fuzzy or AI-generated mapping is claimed.
- Linked topics show the mock dates/scores and the corresponding daily topic-MCQ volume/accuracy when available.
- No record schema, Apps Script endpoint, encrypted storage, or access-control rule is changed.

This is intentionally conservative because the existing mock record stores weak topics as free text, not as structured topic IDs.
