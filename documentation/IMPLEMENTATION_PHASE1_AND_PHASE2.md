# UPSC CSE Study Group — Phase 1 + Phase 2

This package combines personal topic-level weak-area detection with Phase 2 mock-to-syllabus correlation.

- Phase 1 details: `IMPLEMENTATION_TOPIC_WEAK_AREA_DETECTION.md`
- Phase 2 details: `IMPLEMENTATION_MOCK_TO_SYLLABUS_CORRELATION.md`

Phase 2 matches the existing GS mock `weak` free-text field against tracked topic names using exact normalized matching. It does not introduce a structured mapping field or new record schema. Ambiguous and unmatched names are surfaced instead of guessed.

Only `public/index.html` is changed for these two features. The existing Apps Script backend and Netlify functions are retained. Do not run database setup, change `KDF_SALT`, edit `EncryptedRecords`, or change passphrase authentication for this update.
