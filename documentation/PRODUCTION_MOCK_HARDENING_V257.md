# Production mock hardening — v257

## Corrected issues
- Excluded mock API calls from the global fetch request-loader overlay. This is necessary because the fetch wrapper independently tracked API calls even when the `gas()` helper marked mock requests as quiet.
- Made submission idempotent. If Apps Script commits a score but the HTTP response is lost, retrying the same attempt returns the saved result rather than reporting a false failure.

## Existing protections retained
- Full question preload before server timer activation.
- Session-scoped paper and answer persistence.
- Server-authoritative start/deadline and score calculation.
- Duplicate-click submission guard and bounded request timeout.
- Refresh recovery and expiry auto-submit.

## Verification
Run `npm run build`. This is static and regression validation; live deployment/network testing is still required.
