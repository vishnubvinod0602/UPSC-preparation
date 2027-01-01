# v379 — CSAT question-bank integrity and retrieval repair

## Changes
- Added strict server-side validation for the compact 16-question daily CSAT bank: 10 Quantitative Aptitude, 3 Logical Reasoning, 3 Passage Comprehension; four distinct non-empty options; valid answer index; explanation; unique normalized stems.
- Validates one shared passage with three linked questions or three passages with one linked question each. Passage indexes and nested question records must match the canonical question list.
- Student retrieval now validates the complete compact bank before writing a student claim. A malformed bank cannot consume a claim slot.
- Improved not-ready messaging to display the server's actual diagnostic message rather than a generic full/mini-bank message.
- Preserved historical duplicate checks, existing question banks, student attempts, encrypted records, passkeys, KDF metadata and archives.
- Updated release/API diagnostic version and service-worker cache to v379.

## Verification
- `npm run build` passed, including static implementation validation and the complete regression suite.
- No live Apps Script or Google Sheets calls were made. The release does not automatically publish or overwrite any bank.

## Deployment
Deploy the ZIP contents to Netlify. After deployment, use the Admin CSAT JSON importer to validate and publish the intended date's bank, then test retrieval using both student accounts. Existing published banks are not overwritten.
