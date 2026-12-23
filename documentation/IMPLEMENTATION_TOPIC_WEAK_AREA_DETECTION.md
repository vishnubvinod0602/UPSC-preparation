# Topic-level weak-area detection

## Change
Added a personal topic-level weak-area panel to the existing Insights tab.

## Evidence used
- Daily progress records with subject, topic, attempted, correct and wrong counts.
- The student's own unresolved error-log records.
- The student's latest syllabus confidence value.
- The student's own pending revision records and subject-tracker test status (context only).

## Classification rules
- Weak area: at least 5 logged attempts and accuracy <= 60%, or at least 2 unresolved errors, or latest syllabus confidence is Low.
- Needs attention: at least 5 logged attempts and accuracy <= 75%, or at least 1 unresolved error.
- Insufficient MCQ data: fewer than 5 logged attempts and no stronger warning signal.
- Otherwise: On track.

Accuracy is calculated as correct / (correct + wrong). Subject-level totals are not allocated to topics. Mock-analysis free-text weak-topic fields are not parsed because they do not provide a reliable structured subject-topic mapping.

## Privacy
The panel filters records to the currently authenticated student's own records. It does not expose personal error notes or topic analytics to the other student.

## Deployment
This update changes the website frontend only. It does not alter Apps Script, encrypted record formats, passphrase authentication, KDF_SALT, EncryptedRecords, or database setup.
