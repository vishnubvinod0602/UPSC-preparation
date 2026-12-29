# v327 — Diagnostic precision and actionable repair guidance

## Changes
- Removed the fixed six-account assumption from the Gemini account-pool diagnostic. The pool check now reports the number of unique credentials actually detected; missing credentials are a warning only when the configured deployment expects more.
- Gemini live probes now allow up to 15 seconds, keep response-body parsing inside the timeout, and distinguish quota/rate-limit, credential/permission, blocked prompt, truncated output, empty response, provider outage, timeout and network failures.
- Empty Gemini responses now include safe finish-reason and prompt-block metadata without exposing credentials.
- Security response headers are inspected on the deployed website document (`HEAD /`) instead of being inferred from the Netlify API function response.
- Storage diagnostics now return expected and actual header labels plus column count for each required sheet. They still do not return row contents, IDs, salts, tokens or encrypted payloads.
- PDF recommendations now map to the observed failure class instead of giving every Gemini failure the same generic advice.

## Safety
- No automatic spreadsheet schema migration was added. Back up the spreadsheet and inspect the actual `SentNotifications` header before any repair. Do not reset `EncryptedRecords`, `AppMeta` or `KDF_SALT`.
- The build does not validate live Gemini quota, deployed response headers, or the live spreadsheet. Run Admin → System Diagnostics after deployment.

## Verification
- `npm run build` passed, including the full regression suite and v327 diagnostic classification tests.
- Apps Script syntax check passed.
- No live service requests were made during local validation.
