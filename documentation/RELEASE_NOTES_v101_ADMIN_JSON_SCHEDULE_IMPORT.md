# Release v101 — Admin JSON schedule import

## Admin workflow
- Added/extended the Admin → Shared master plan JSON upload workflow with file selection, preview, validation, explicit confirmation, and apply.
- Supports the uploaded UPSC 108-day schedule JSON format directly.
- Reads `daily_schedule` (exactly 108 ordered days from 28 Dec 2026 through 14 Apr 2027) and converts it into the website's shared `plan108` structure.
- Derives the shared subject/topic list from each daily `main_topic` and `subtopics_and_tasks`; the uploaded schedule defaults to replace mode so the subject list can be changed as requested.
- Reads `fortune_ias_pts` and adds each test as a dated Important checkpoint; multiple tests on one date become separate checkpoints.
- Existing custom `subjects`/`syllabus`, `calendarEntries`/`events`, and optional `mode: merge|replace` formats remain supported.
- Daily calendar events are generated from the imported 108-day plan. Event titles remain subject-only and descriptions remain subject plus topics. PTS test days are represented by their imported checkpoint events rather than duplicate daily subject events.
- Refreshes admin editors, subject selectors, subject tracker, daily plan editor, calendar view, and Telegram daily plan after a successful save; requests automatic calendar sync.
- Adds the uploaded schedule JSON as the downloadable admin import template.

## Data protection
- Student syllabus completion/progress records are not overwritten or deleted.
- Existing important dates are retained; imported duplicate title/date pairs are skipped.
- Personal Google Calendar events are not targeted by the import. Existing managed-event reconciliation protections remain in place.
- Import is admin-only and requires preview validation plus explicit confirmation before saving.

## Validation
- Project static validation passed (150 project files).
- Calendar sync lock protocol checks passed.
- Sample JSON validation test passed: 26 derived subjects, 543 topics, 108 daily plan days, and 16 PTS checkpoint events.
- No live backend or Google Calendar requests were made; deployment and live sync require testing in the configured environment.
