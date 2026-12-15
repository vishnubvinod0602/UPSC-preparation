# UPSC Prelims Tracker — next release

This release keeps the existing Telegram authentication, encrypted record store, Netlify functions and Apps Script API intact.

## Included
- TailAdmin-inspired visual refresh: white dashboard cards, cool-gray canvas, indigo accents, cleaner tables and responsive navigation.
- 108-day Prelims roadmap: 28 Dec 2026–14 Apr 2027; 15 Apr is the transition to the full-length test phase.
- 63-day first coverage, 21-day Revision 1, 14-day Revision 2 and 10-day final consolidation.
- Automatic spaced-revision records (1, 7, 15 and 30 days) when a student records first reading complete or PYQs completed. Scheduling is idempotent per subject/topic/cycle.
- Expanded score intelligence: MCQ accuracy, attempt outcomes, negative marks, GS trend, CSAT qualification trend, recurring error categories, readiness comparison metrics.
- Mutual student comparison for agreed progress and score metrics; personal notes and detailed error explanations remain private.
- Master syllabus remains editable by admin; each student's progress remains owner-specific.

## Deployment
1. Back up the current repository and spreadsheet before deploying.
2. Replace the repository files with this archive's `UPSC-preparation/` contents, preserving your existing environment variables.
3. Do not change Netlify environment secrets, Apps Script Script Properties, spreadsheet IDs, encryption passphrase or KDF salt.
4. Deploy through the existing GitHub → Netlify connection.
5. Test both Telegram accounts, unlock existing data, add a syllabus milestone, verify four revision records, enter GS/CSAT mock data, and confirm comparison visibility.
6. The Apps Script record validator must already allow record types `revision`, `syllabus`, `mock`, `csatmock`, `progress`, `error`, `pyq`, `csat`, and `masterplan`.

## Important
The 108-day plan is a suggested study allocation, not a guarantee of exhaustive coverage. The admin may adjust the shared master syllabus and phase labels. Historical student records are not deleted by this front-end release.
