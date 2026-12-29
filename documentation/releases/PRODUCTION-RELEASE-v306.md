# v306 — Website-only previous-day checklist access code

- Added a Previous-day checklist card to the website Study Plan tab. Students can select a past date, load its published tasks, and review their own completion state.
- Every previous-day tick/untick prompts for the admin-shared code. The browser sends the code only to the authenticated API; no localStorage/sessionStorage persistence.
- Admin Communication controls can set/rotate or disable the code.
- Apps Script stores only a salted SHA-256 hash and salt in Script Properties. Admin-only actions manage the code. Student mutation is server-verified and rejects today/future dates.
- Existing `setTelegramChecklist_` remains the final persistence path, preserving the v304 read-back verification behavior.
- Telegram Mini App UI is not changed; this feature is website-only.
- Deploy Netlify and Apps Script together. No live data was changed.
