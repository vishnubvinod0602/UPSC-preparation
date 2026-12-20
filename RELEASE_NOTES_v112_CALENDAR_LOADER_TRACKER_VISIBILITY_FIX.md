# v112 — Calendar loader tracker visibility fix

- Prevents generic tracked API requests from replacing the calendar-specific loader while a Google Calendar sync is active.
- Forces the calendar tracker to remain visible throughout active sync and updates its accessible progress description with stage, day and verification percentage.
- Does not expose the tracker during ordinary login, secure-connection checks, or other loading scenarios.
- Preserves the existing resumable finalization, event manifest verification and duplicate-prevention behaviour.

Validation: static project validation, calendar lock protocol checks, event manifest checks, Netlify API syntax, Apps Script syntax and ZIP integrity. No live deployment/browser/Google Calendar test was performed.
