# Mock loading resilience — v256

- Mock API calls use inline status messages and do not activate the full-screen application loader, so the question paper remains interactive during an attempt.
- Mock API calls have a bounded 30-second network timeout; timeout messages preserve the browser-session snapshot.
- Submit is guarded against duplicate clicks and shows an inline submitting state.
- If submission fails, answers remain saved and a retry action is offered.
- Expiry submission can be retried within the server's existing submission grace window.
- Timer activation is idempotent: if the server starts an attempt but the response is lost, retrying activation returns the original start time/deadline instead of starting a new timer.
- Server-side answer validation, deadline checks and scoring remain authoritative.
