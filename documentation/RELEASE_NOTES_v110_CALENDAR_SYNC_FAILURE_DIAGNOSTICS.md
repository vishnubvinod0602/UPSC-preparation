# v110 — Calendar sync failure popup and failure-point diagnostics

## Changes
- Calendar synchronization failures now open a clear site-wide failure dialog.
- The dialog identifies the stage where the failure occurred: preparation, event batch saving, event-ID verification, or obsolete managed-event cleanup.
- When applicable, it reports the batch number, the related 108-day plan day/date or checkpoint group, and verification completion percentage/count.
- The technical error is included in expandable-style diagnostic detail area provided by the existing site dialog, along with the safe recovery instruction.
- Existing resumable finalization behavior is preserved. A failure after finalization starts retains its checkpoint; an earlier failure attempts to abort the incomplete sync.
- The calendar progress tracker remains limited to active syncs; this change does not alter other loading-page scenarios.

## Validation
- Static implementation validation passed.
- Calendar sync lock protocol checks passed.
- Exact calendar event manifest checks passed.
- Netlify API and Apps Script syntax checks passed.
- No live Google Calendar, Apps Script, Netlify, or browser test was performed.
