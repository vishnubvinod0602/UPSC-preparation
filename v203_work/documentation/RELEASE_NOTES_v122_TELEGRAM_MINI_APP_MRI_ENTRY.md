# v122 — Telegram Mini App MRI entry

- Added an MRI entry card to the Telegram Mini App with GS/CSAT context and direct actions for opening the full MRI evaluator and its history.
- Added an authenticated-workspace deep link (`/#mri`) so the shortcut opens the existing MRI tab after the website workspace becomes available.
- Reuses the existing MRI evaluator, encryption, validation, student ownership checks, edit/delete/print history and backend record path. No parallel MRI database or plaintext Mini App storage was introduced.
- Preserves existing Mini App timer, schedule, checklist, partner progress, profile and website dashboard functionality.

Validation: static project validation, calendar lock checks, event-manifest checks, API syntax, and inline Mini App/main-page JavaScript syntax passed. Live Telegram authentication and live MRI save/retrieval were not exercised.
