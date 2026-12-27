# UPSC Study Website v288 — 144-day Study Plan Import Compatibility

## Changes
- Updated the administrator JSON importer to accept consecutive daily schedules from 1 to 366 days instead of requiring exactly 108.
- Validates the uploaded plan's actual start/end dates and optional `period.total_days` metadata.
- Imports all 144 daily entries from the supplied 28 Dec 2026–20 May 2027 plan, retaining each day's main topic, task list, and day type in the shared plan.
- Imports the 18 `fortune_ias_pts` checkpoint groups into the shared calendar as individual dated test entries.
- Preserves the schedule's descriptive metadata (execution framework, revision cycle, exam scope, notes, mock phase, source alignment, etc.) in `studyPlanMetadata`.
- Supports longer plan text in the existing plan editor and displays the imported plan's real day count and date range.
- Keeps the existing 108-day Telegram daily-plan sync path unchanged; longer plans are saved to the website master plan without sending an incompatible payload to that legacy endpoint.
- Raises JSON import file limit to 2 MB and adds a regression test using the exact uploaded 144-day JSON fixture.

## Safety / data preservation
- The import still uses the existing administrator preview and explicit confirmation flow.
- Existing student progress and personal Google Calendar events are not reset.
- Calendar entries are deduplicated by date and title; the existing 100-important-date cap remains in place.

## Verification
- The exact supplied JSON fixture is validated by `test-v288-144-day-study-plan-import.mjs`.
- Build validation and the existing regression suite are run before release.
- Live Netlify, Apps Script, Telegram and Google Calendar integration tests are not performed by this local build.
