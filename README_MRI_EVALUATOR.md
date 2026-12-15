# Fortune PTS MRI Evaluator

This release adds an MRI evaluator for the Fortune IAS PTS Cycle 1 schedule from the 18 October 2026 mock through PTS 35 (16 May 2027). The selector includes the mock and all PTS entries listed in the uploaded Fortune PTS 2027 Cycle 1 schedule, including ART, sectional GS, CSAT and comprehensive test entries.

- GS and ART use the general MRI Sheet 2.0 structure: attempted/correct/wrong/score, pre-test self-assessment (content coverage, conceptual clarity, question practice), root-cause analysis, reflection, additional reasons, mentor feedback and action plan.
- CSAT entries additionally expose the CSAT sheet diagnostics: preparation/practice ratings, section-wise accuracy, total/comprehension time, time management, stress, easiest-question selection, getting trapped, and three-round time/accuracy.
- Each evaluation is saved as an encrypted `mri` record under the signed-in student's account and is displayed in that student's MRI history.
- GS score calculation: +2 correct, -2/3 wrong. CSAT score calculation: +2.5 correct, -5/6 wrong. Wrong answers are derived as attempted minus correct; this evaluator assumes all attempted questions are either correct or wrong.

## Required Apps Script compatibility update

The Apps Script `validateRecord(record)` allow-list must include `mri` in its permitted `recordType` values. Add `"mri"` to the existing list without removing any existing values, then deploy a new Apps Script version. Do not change encryption settings, KDF salt, secrets, or existing records.

This ZIP does not include or modify Apps Script `Code.gs` or Netlify functions. Back up the current working release before deploying. Test saving and reloading an MRI entry for each student account before relying on it.
