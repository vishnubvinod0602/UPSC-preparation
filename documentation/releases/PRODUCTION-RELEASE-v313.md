# v313 — Shared Gemini deadline and reliability hardening

## Fixed
- Daily GS generation now creates one absolute 60-second deadline before API-key rotation.
- The same deadline is passed to every primary/backup-key attempt and every model candidate. A failed key no longer grants the next key a fresh 60-second generation window.
- Backup-key rotation stops when the shared deadline is reached and returns an explicit `GEMINI_SHARED_DEADLINE_EXCEEDED` / HTTP 504 failure rather than silently extending the run.
- Added regression coverage for deadline propagation across multiple keys and for refusing to start another key after expiry.
- Bumped package version to 1.0.313.

## Verified
- Full `npm run build` and the complete existing regression suite passed after the code changes.
- No live Gemini, Telegram, Apps Script, Calendar, or Netlify service requests were made; production connectivity and quotas remain deployment checks.

## Remaining deployment hardening
- A dependency lockfile could not be generated in this environment because npm registry metadata for `@simplewebauthn/server` was unavailable (offline cache miss / registry request timeout). Generate and commit `package-lock.json` in an environment with registry access using `npm install --package-lock-only --ignore-scripts`.
- The current frontend relies on inline scripts, handlers, and styles. Removing `unsafe-inline` from CSP without first migrating those features would break the site. CSP nonce/hash migration remains a separate compatibility-sensitive task; the current policy is retained intentionally rather than shipping a broken dashboard.
- Admin diagnostics still distinguish endpoint/configuration checks from end-to-end provider transactions. Run live integration tests with deployment credentials before production certification.
