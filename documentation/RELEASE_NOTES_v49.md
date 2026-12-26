# Release v49 — Mini App and website reliability corrections

Baseline: v48.

## Changes

- Personal and shared timer actions are now mutually exclusive per timer mode while a request is in flight. All related controls remain disabled until the action completes.
- Timer refreshes are skipped while a timer action is active, and in-flight refresh responses are invalidated when an action begins so an older state response cannot overwrite a newer action result.
- Timer and checklist polling each use a single-flight guard to prevent overlapping requests.
- Checklist refresh responses use a generation counter so a response started before a checklist edit cannot overwrite the newer local result.
- The existing six/seven-task checklist definition remains aligned with the Apps Script task-count rule: six base tasks, plus one checkpoint task when the day's plan has a checkpoint.
- Mini App API and Telegram-auth errors retain HTTP status information. Authentication failures now display a specific instruction to reopen the Mini App from the group launch button; transient errors retain retry behaviour.
- Existing server-side student identity, per-student checklist storage, timer locking, encryption, and 108-day plan are unchanged.

## Deployment

Deploy the full v49 project to Netlify. No Apps Script source change is required for these frontend Mini App concurrency and error-message corrections. Keep the currently deployed canonical Apps Script backend and all existing environment variables, spreadsheet IDs, script properties, and encryption secrets.

## Validation

- `npm run build` passed.
- JavaScript and Apps Script syntax checks passed.
- Frontend API mappings passed.
- Calendar sync lock static protocol checks passed.
- Mini App static regression checks passed; 25 unique HTML IDs found.
- ZIP integrity check passed.
- No live browser, Telegram, Netlify, Apps Script, or Google Sheets requests were made.
