# UPSC Study Website v290 — Compact 144-Day Timetable Import

## Purpose
Adds compatibility for the compact timetable JSON schema supplied for the UPSC CSE Prelims 2027 plan, while preserving the existing v289 website and Telegram checklist synchronization.

## Supported JSON fields
- `period` with start, end, total_days, expected_prelims_date and rbi_grade_exam_date.
- `source_conflicts_resolved`, `daily_hour_framework`, and other timetable metadata.
- `daily_schedule[]` with day, date, weekday, day_type, subject, main_topic, subtopics, second_gs, csat, current_affairs, mcq_target, recall and buffer.
- `fortune_ias_pts_calendar[]` with date, test and scope.
- Legacy `subtopics_and_tasks[]`, `fortune_ias_pts[]`, `calendarEntries`, and syllabus/subjects formats remain supported.

## Telegram checklist behavior
- Every imported day is normalized into the shared master plan and sent to the Telegram checklist mirror.
- Checklist tasks are created from the timetable's subtopics, second GS block, CSAT, current affairs, MCQ target, recall and buffer fields. Empty/explicitly skipped blocks are omitted.
- The mirror accepts up to 366 consecutive days; the supplied 144-day range is supported.
- Admin reload preserves the imported plan rather than replacing it with the legacy default schedule.
- Student checklist completion history is preserved; only the published daily plan mirror is refreshed.

## PTS calendar
`fortune_ias_pts_calendar` test and scope are combined into dated Fortune IAS PTS calendar entries. Existing calendar items are retained and duplicate title/date entries are not added again.

## Safety
- JSON preview/validation remains required before applying.
- Existing student progress and personal Google Calendar events are not deleted.
- The existing syllabus is left unchanged when the compact timetable does not supply a separate syllabus object.

## Verification
- Added `test-v290-compact-timetable-import.mjs` for the compact schema, 144-day date span, PTS calendar mapping, metadata retention and Telegram mirror compatibility.
- Full automated build and ZIP integrity checks are run for this release.
- Live Netlify, Apps Script, Google Sheets and Telegram operation require deployment verification.
