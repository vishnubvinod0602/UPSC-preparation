# Release v99 — Shared calendar checkpoint authorization fix

## Root cause
The v98 frontend began sending scheduled mock reminders, CSAT mock checkpoints, and administrator-entered important-date checkpoints. The Apps Script shared-event validator still approved only 108-day plan entries and scheduled GS mock dates, so it rejected the new event keys.

## Repair
- Approves the existing 108-day plan study, CSAT, and checkpoint key/date format.
- Approves scheduled GS mock checkpoints and one-day-prior reminders only when their index and date match the configured schedule.
- Approves scheduled CSAT mock checkpoints and one-day-prior reminders only when their index and date match the configured schedule.
- Approves `prelims-important-<id>` checkpoints only when a shared master-plan record exists.
- Retains strict date validation, scope validation, event batch validation, student ownership, sync locks, and finalize-only-after-all-batches behavior.
- Does not change event titles/descriptions or frontend UI.

## Deployment
Deploy this release's `Google_Apps_Script_Backend.gs` as a new Apps Script Web App version. Keep the existing Web App URL, deployment access settings, Script Properties, spreadsheet ID, and API secret. The frontend can remain on v98; this release ZIP includes the complete matching project.

## Validation
Apps Script syntax, full project static validation, and calendar sync lock protocol checks passed. No live Google Calendar request was made.
