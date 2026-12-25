# v179 — Daily MCQ button action recovery

- Replaced the inline `onclick` dependency for the “Get 10 concept questions” button with an explicit, one-time click listener.
- Exposed the action on `window` for a stable event binding.
- Moved planner-date lookup inside the action's `try/catch`; previously an exception during that lookup could occur before the visible error path.
- Added immediate loading feedback, guarded UI element access, a visible fallback error notice, operational event reporting, and safe button restoration.
- Added regression assertions for the event binding and error-handling order.

Validation: `npm run build` passes, including JavaScript syntax and existing regression suites. These are static tests; no live Netlify, Apps Script, Gemini, or real-browser click test was performed.
