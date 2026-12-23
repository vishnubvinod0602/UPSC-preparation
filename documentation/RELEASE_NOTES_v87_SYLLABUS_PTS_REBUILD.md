# v87 — Master Syllabus and Fortune PTS Cycle 1 Alignment

## Master syllabus
- Replaced the abbreviated legacy syllabus with the uploaded UPSC Prelims 2026 Master Topic Checklist.
- Added all 20 subject sections and 665 topic entries, including GS, current affairs, defence/security, public administration and both CSAT sections.
- Existing topic-progress UI, confidence, next-revision, notes and subject tracker now draw from the expanded default syllabus.

## 108-day plan
- Kept the current 108-day window: 28 Dec 2026 to 14 Apr 2027.
- Rebuilt the default day-plan generation using the expanded syllabus topic names.
- Added the PTS Cycle 1 checkpoint map for tests falling inside this window:
  ART 02 (03 Jan), PTS 11 (10 Jan), PTS 12 (17 Jan), PTS 13 (24 Jan), PTS 14 (31 Jan), ART 03 (07 Feb), PTS 16 (14 Feb), PTS 17 (21 Feb), PTS 18 (28 Feb), PTS 19 (07 Mar), ART 04 (14 Mar), PTS 21 (21 Mar), PTS 22 (04 Apr), PTS 24 (11 Apr).
- Added the Fortune weekly rhythm: Sunday PYQ lab + weekly test; Monday, Tuesday, Thursday and Friday daily planner + test + content enrichment; Wednesday mentor-led peer analysis; Saturday revision.
- Admin day editor remains available to adjust the shared master plan and save it through the existing backend.

## Important deployment note
Existing shared master-plan data already saved in the backend can take precedence over local defaults. An administrator should open Admin → Shared Master Plan, reload, review the new defaults and save the updated syllabus and 108-day plan to publish them to all students. Existing student progress records are not deleted.

## Validation
- 4 inline JavaScript blocks pass Node syntax checks.
- `npm run build` passes, including project validation and calendar sync-lock checks.
- No live Google Sheets, Telegram, authentication or external integration calls were performed.
