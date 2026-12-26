# Mock preloading and session recovery — v255

- The complete GS/CSAT mock paper is fetched and rendered before the timer starts.
- The browser stores the active question snapshot and selected answers in `sessionStorage` (not cookies; a full paper exceeds cookie-size limits).
- The client then calls `startPyqMock`; the server resets the authoritative attempt start timestamp and returns the deadline.
- Refreshing the same browser tab/session restores the paper and answers and resumes against the original server deadline.
- Answer changes are persisted immediately. Successful submission clears the session snapshot.
- The existing server-side snapshot, answer-key validation, deadline enforcement and scoring remain authoritative.

Deploy the updated Netlify site and the updated Apps Script backend together.
