# UPSC Study Website v318 — Expanded Admin System Diagnostics

## Diagnostic panel
- Rebuilt Admin System Diagnostics into categorized checks with Healthy / Warning / Failed outcomes, per-check elapsed time and a run summary.
- Added separate checks for Netlify API health, Apps Script reachability/authentication, server environment configuration, Gemini account pool, current and previous-day checklist reads, previous-day code status, admin settings, study plan, storage schema, operations sheet availability, Calendar permissions, Gemini logs, MCQ quota, PYQ repository, mock history, weekly reports, weekly timer summary, checklist history and passkey credentials.
- Fixed the weekly timer diagnostic to pass a valid Monday-to-Sunday date range.
- Added report export via Copy report (JSON).
- Checks are grouped and run in small batches to avoid overwhelming Apps Script.

## Live Gemini account test
- Added an authenticated, administrator-only `diagnoseGeminiAccounts` API action.
- Sends one tiny `generateContent` request per configured AI Studio key, in parallel, with a 9-second per-account timeout.
- Returns only safe account slot/label, provider HTTP status, diagnostic reason and latency. API key values are never returned.
- Distinguishes invalid/permission, quota/rate-limit, provider unavailable, timeout and successful generation.
- This test consumes a small amount of Gemini quota per configured account.

## Safety
- No study records, checklist items, timer sessions, questions, mock attempts, Calendar events or passkeys are created, edited or deleted by the diagnostics.
- Live Gemini probe is the one exception to pure reads: it makes a minimal generation request to validate credentials and model access.

## Verification
- `npm run build` passed, including the new v318 diagnostic regression test.
- Static project validation passed across 458 files.
- Apps Script syntax check passed.
- No live external services were called during build verification.
