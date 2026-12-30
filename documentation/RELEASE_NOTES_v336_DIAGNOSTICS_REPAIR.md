# v336 — Diagnostics and SentNotifications repair

- Adds an administrator-only, confirmation-gated repair for the known legacy `SentNotifications` header `Date | Type | Recipient | Status`.
- The repair changes only cell A1 to `CreatedAt`; it refuses unknown header layouts and preserves all existing rows.
- Adds a visible Admin Operations control and reruns the read-only storage diagnostic after repair.
- Extends the per-account Gemini diagnostic probe timeout from 15 to 25 seconds to reduce false timeout warnings on slow responses. This does not change generation deadlines or credential rotation.
- No live spreadsheet or Gemini API was accessed during build validation. Deploy the updated Apps Script source as a new Web App version before using the repair action.
