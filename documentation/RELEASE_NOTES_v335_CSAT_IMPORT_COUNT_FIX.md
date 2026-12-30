# v335 — Manual CSAT import count fix

- Fixed a blocking manual CSAT import bug that counted the 16 passage-linked questions twice.
- The flat `questions` array remains the canonical 40-question set; `passages[].questions` is the nested reading-passage representation.
- Kept checks for 8 passages, 16 passage questions, and 8 questions each in Logical Reasoning, Quantitative Aptitude, and Decision Making.
- Added a regression test to prevent reintroducing the 56-versus-40 count mismatch.
