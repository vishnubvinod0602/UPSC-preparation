# Release v98 — Calendar event refinement and automatic synchronization

- Daily 108-day plan event titles contain only the subject.
- Daily study event descriptions contain only the subject and assigned topics.
- 108-day plan milestones remain distinct Important checkpoint events.
- Scheduled GS and CSAT mocks remain Important checkpoint events, with reminders one day before each scheduled mock.
- Student-owned personal activity records remain personal Important checkpoint events.
- Admin-entered important dates remain Important checkpoint events.
- Manual Sync now always asks for confirmation before starting; Cancel makes no sync request.
- Automatic sync runs after a connected calendar is registered and after successful record create, record delete, or shared 108-day plan save. Automatic sync does not interrupt the user with a confirmation dialog.
- Automatic sync is debounced to coalesce rapid consecutive saves and queues one follow-up sync if another sync is already running.
- Existing backend ownership, batching, lock and finalize protections are retained.

Validation: frontend inline JavaScript, Netlify API, Apps Script syntax, project static validation, and calendar lock protocol checks passed. No live Google Calendar requests were made.
