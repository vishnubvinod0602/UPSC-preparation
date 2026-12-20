# v118 — Calendar sync-lock authentication guard

## Issue
The site issued `googleCalendarSyncLockStatus` when no authenticated session was available (and exposed the admin lock panel outside the admin role). The API correctly rejected the request with “Please sign in with Telegram”, but the resulting error surfaced as an operational failure and could disrupt the page experience.

## Fix
- Restrict the sync-lock administration panel to an authenticated administrator.
- Do not request lock status during login or for ordinary student sessions.
- Keep the admin-only lock status refresh available after an authenticated admin session is established.
- Preserve the existing API authorization; no weakening of authentication or public exposure of lock state.
- No changes to calendar event data, sync checkpoints, bot tokens, student records, or Apps Script backend.

## Deployment
Deploy the ZIP from its root to Netlify. No Apps Script redeployment or database reset is required.

## Validation boundary
Static source checks only; live Netlify authentication and browser testing are still required.
