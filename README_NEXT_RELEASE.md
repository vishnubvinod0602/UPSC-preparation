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


## Revised 108-day plan and admin editing

- Default plan: 28 Dec 2026–14 Apr 2027 (108 consecutive days).
- The default plan gives subject-specific first coverage, CSAT preparation, integrated revision and final consolidation. Daily CSAT practice remains 30 minutes, with current affairs and short active recall throughout.
- Selective Fortune IAS PTS alignment is limited to relevant sectional GS/CSAT checkpoints: 10 Jan (Polity), 17 Jan (Physical Geography), 24 Jan (Medieval India + linked culture), 31 Jan (CSAT revision), 14 Feb (Economy), 21 Feb (Indian Geography), 28 Feb (Modern India), 7 Mar (CSAT), 21 Mar (Budget/Economic Survey), 4 Apr (CSAT sectional only), and 11 Apr (CSAT revision).
- PTS ART tests and comprehensive GS tests are not used to control this plan. The 4 Apr and 11 Apr comprehensive GS tests are explicitly excluded; only the CSAT sectional checkpoints on those dates are used.
- Admin-only editor is in Admin → Shared master syllabus and study phases. It supports one row per day in this format:
  `day | date | phase | subject | focus | checkpoint`
- Keep exactly 108 rows in day order. Dates are fixed to preserve the 28 Dec–14 Apr window; admin can edit phase, subject, focus and checkpoint. Saving updates the shared master plan for both students. Student progress records and historical scores are not deleted.
- Validation performed: JavaScript syntax check; 108-row count; continuous dates; sectional checkpoint dates. This is not a live Netlify/Apps Script integration test. Keep a backup and test admin/student logins before relying on the release.

## Hand-finished UI and UPSC journey loader

- Refined the visual system toward a restrained, deliberately authored product UI: flatter surfaces, consistent 7–10px control/card radii, less decorative gradient/glass treatment, clearer typography and quieter hover states.
- Added a custom animated exam-journey loader with a walking candidate moving through three milestones: Prelims, Mains and Interview.
- The loader appears during initial session verification, Telegram sign-in handoff and local encrypted-record unlock. It does not replace or modify the authentication flow.
- Added a compact Prelims → Mains → Interview route on the login page.
- Respects reduced-motion preferences.
- Existing dashboard features, API calls, Telegram authentication functions and encryption logic were not intentionally changed.

## Subject-wise daily study tracker

Added a Subject tracker workspace. It reads the selected date from the shared 108-day plan and automatically displays that day's scheduled subject, focus, day number and phase. It lists the subject's syllabus chapters and provides independent student checkboxes for class completion, sectional test, four revision cycles and short notes, plus remarks. Each chapter/date entry is saved as an encrypted personal `progress` record with `trackerKind: subjectTracker`; no new spreadsheet tab, record type, authentication flow or encryption format is required. Tracker rows are excluded from daily MCQ analytics and calendar study-log events.
