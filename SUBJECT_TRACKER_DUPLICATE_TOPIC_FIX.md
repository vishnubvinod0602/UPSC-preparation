# Subject Tracker duplicate-topic correction

- The shared master syllabus is now the single source of truth for Subject Tracker subjects and topic rows.
- The tracker no longer appends 108-day plan focus labels as additional syllabus topics. Daily focus labels are schedule entries, not extra chapters.
- Exact duplicate topic labels are filtered after Unicode normalization, case folding, punctuation/spacing normalization, and trimming.
- Subject names are de-duplicated using the same normalization.
- The 108-day plan remains unchanged and still determines the plan-day count for each subject.
- No saved progress, user accounts, encryption settings, KDF_SALT, EncryptedRecords, Apps Script storage, or calendar settings were changed.

Static source checks only; deployment and live database behavior have not been tested.
