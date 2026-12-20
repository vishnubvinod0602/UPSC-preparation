# v124 — deployed JavaScript syntax error fix

## Defect
The MRI PDF export HTML template contained a nested Mini App navigation `<script>` block. Its literal closing `</script>` was parsed by the browser as the end of the containing page script, truncating the main JavaScript and producing `Uncaught SyntaxError: Unexpected end of input` (reported at the premature closing line).

## Fix
Removed the misplaced Mini App navigation block from the MRI PDF template. The actual Mini App MRI shortcut remains in `public/telegram-mini-app.html`, and the dashboard `showTab()` query-parameter handler for `?openTab=mri` remains intact. No authentication, MRI storage, student data, passkeys, calendar records, bots, or environment settings were changed.

## Validation
- `node scripts/validate-build.mjs` — passed (169 project files; JS/Apps Script syntax, environment template and frontend API mappings).
- `node scripts/verify-calendar-event-manifest.mjs` — passed.
- `node scripts/verify-calendar-sync-lock.mjs` — passed.
- No live Netlify, Telegram, Google Apps Script, or Google Calendar requests were made.
