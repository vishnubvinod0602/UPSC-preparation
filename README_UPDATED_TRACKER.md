# UPSC CSE Study Group — Updated Tracker

## What changed
- Added a shared master syllabus editor for the administrator.
- Added per-student syllabus topic progress, confidence and next-revision date.
- Admin remains a student and tracks their own preparation independently.
- Updated the preparation phases:
  - 28 Dec 2026–28 Feb 2027: foundation / first coverage
  - 1–21 Mar 2027: revision cycle 1
  - 22 Mar–4 Apr 2027: revision cycle 2
  - 5–14 Apr 2027: final consolidation
  - 15 Apr–20 May 2027: full-length test phase
- Added 12 GS mock dates and 6 CSAT full-length mock dates.
- Added CSAT full-length score analysis using +2.5 for correct and −5/6 for incorrect; qualifying threshold is 66.67/200.
- Added daily CSAT 30-minute adherence summary.
- Removed study-hour and time-taken fields from new daily progress / GS mock entries.
- Hid other students' personal notes and error explanations in the website interface.
- Retained Telegram login, AES-GCM browser encryption, Netlify functions, Apps Script integration and existing records.

## Deployment
1. Keep a copy of your current live project and spreadsheet backup.
2. Extract this ZIP.
3. Upload the project files to the same GitHub repository, preserving the existing repository root.
4. Commit and push. Netlify should build from GitHub as before.
5. Sign in and unlock records with the existing shared passphrase.
6. As admin, open **Admin → Shared master syllabus and study phases** and save the syllabus.
7. Both students can then use **Syllabus tracker** to record their own progress.

## Important Apps Script compatibility check
The Netlify API now accepts three additional encrypted record types: `syllabus`, `masterplan`, and `csatmock`.
If your Apps Script `validateRecord()` function contains an explicit allowed-record-type list, add these three names to that list. Do not replace other validation logic. Then save and deploy a new Apps Script version. If the function does not use a type allow-list, no Apps Script change is needed.

## Data and privacy notes
- Existing encrypted rows are not migrated, overwritten or deleted by this update.
- The new master syllabus is stored as an encrypted `masterplan` record. Student syllabus progress is stored separately under each student's Telegram account.
- The existing architecture uses a shared encryption passphrase for both students. Hiding personal notes and error-log details from the other student's interface is therefore a UI restriction, not cryptographic isolation. Anyone with access to the shared passphrase and browser-side decryption code could technically decrypt the shared rows. Do not store highly sensitive personal information in these notes.
- The update does not remove the existing passphrase screen or change the encryption key. Automatic unlock remains a separate security change and is not included here.

## Validation performed
- JavaScript syntax checked for all Netlify `.js` / `.mjs` files.
- Inline website JavaScript syntax checked.
- Existing `_compat.mjs`, Telegram authentication handlers and Apps Script connection were preserved.
