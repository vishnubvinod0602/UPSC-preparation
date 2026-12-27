# UPSC Study Website v291 — JSON-driven Subject Tracker

## Changes
- Subject Tracker now derives its subject list and assigned topics from the imported shared master plan as well as the existing syllabus.
- Compact timetable imports retain `main_topic` as the tracker topic and append the supplied `subtopics` detail to the tracker label.
- Tracker updates happen after the shared master plan is saved and refreshed; student progress records remain keyed to the student's existing subject/topic entries and are not deleted by import.
- Updated the study-plan navigation and heading to avoid implying a fixed 108-day duration.
- Rotated the service-worker cache to v291.

## Validation
- `npm run build` passed, including the v291 subject-tracker JSON synchronization regression test.
- Static validator checked 410 project files and JavaScript/Apps Script syntax.
- ZIP integrity is checked separately after packaging.
- No live Netlify, Apps Script, Google Sheets, or Telegram requests were made; deployment behavior still requires production verification.
