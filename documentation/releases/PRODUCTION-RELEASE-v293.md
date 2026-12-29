# UPSC Study Website v293 — v3 JSON compatibility and calendar schedule clearing

## JSON compatibility
- Accepts the uploaded v3 structure with a `metadata` object and `daily_schedule` entries using `exact_subject`, `main_topic`, `subtopics[]`, `second_gs_topic`, `recommended_timings[]`, `csat_task`, `current_affairs_task`, `mcq_pyq_target`, `end_of_day_recall`, and `buffer_catchup`.
- Preserves metadata envelope, source-conflict resolutions, daily hour framework, CSAT/current-affairs/mock plans and weekly timetable metadata.
- Imports the 144-day plan and the 18-entry `fortune_ias_pts_calendar`.
- Converts detailed day fields and time blocks into checklist tasks; preserves the main topic and exact subject.
- Existing syllabus is not replaced when the JSON has no separate syllabus object.

## Calendar schedule controls
- Added administrator-only **Clear old schedule from website calendar**. It removes the shared imported daily schedule and imported JSON PTS checkpoints from the site calendar while preserving syllabus, subject-tracker progress, personal activity logs and manually-added important dates.
- Added administrator-only **Clear old schedule from Google Calendar**. It removes only app-managed shared plan/mock/JSON PTS events whose event marker matches the registry. Manually created Google events and personal calendars are preserved.
- Google Calendar sync now builds events from the active imported plan rather than always regenerating the old default 108-day plan.
- Google Calendar shared plan event validation now supports up to 366 days.
- Reimporting a schedule clears the site-calendar-cleared flag and allows the new schedule to sync.

## Deployment
- Deploy this ZIP to Netlify.
- Deploy `backend/apps-script/Google_Apps_Script_Backend.gs` as a new Apps Script version because the new clear action is server-side and the 366-day event validation changed.
- Admin uploads the v3 JSON using Preview, then Apply.
- To replace an old calendar schedule: clear the website schedule, clear the managed Google Calendar schedule, import the new JSON, then Sync now. The website schedule clear and Google Calendar clear are separate explicit actions.

## Safety and verification
- Both clear actions are administrator-only and require confirmation.
- Google Calendar clear deletes only registered app-managed shared schedule events after verifying their ownership marker; it does not delete whole calendars, manually-created events, or student personal calendars.
- Automated tests cover schema mapping, calendar event source selection, 366-day validation and destructive-action guardrails.
- No live Netlify, Apps Script, Google Sheets, or Google Calendar operation is performed by this build.
