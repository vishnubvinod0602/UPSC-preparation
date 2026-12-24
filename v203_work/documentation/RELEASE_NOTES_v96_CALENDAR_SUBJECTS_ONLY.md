# v96 — Google Calendar subject and subtopic-only events

- Daily 108-day plan calendar events now use the scheduled subject(s) as the event title/summary.
- Event descriptions contain only the daily topic/subtopic focus text.
- Daily checkpoint/test/task entries are no longer generated as Google Calendar events.
- Daily CSAT reminder entries are no longer generated as Google Calendar events.
- Checkpoints and CSAT information remain in the website's study plan/tracker; this change only affects Google Calendar event generation.
- Existing calendar sync confirmation, batch sizing, lock protocol, and backend behavior are unchanged.

On the next successful resync, obsolete app-managed checkpoint and CSAT events from earlier syncs may be removed by the existing reconciliation process. Manually created, unrelated Google Calendar events are not targeted by these source keys.

Static validation passed. No live Google Calendar requests were made.
