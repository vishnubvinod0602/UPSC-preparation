# Shared Google Calendar sync-session lock

- A Script Properties lease lock serializes full synchronization sessions across both students.
- Lock claims/renewals/releases are protected by ScriptLock for atomic updates.
- The first batch claims the lease; every later batch must present the same student ID, sync ID and batch count.
- The lease is renewed for 15 minutes on each batch. Expired leases can be claimed by a new sync.
- A different student receives a clear conflict message and cannot start a competing sync.
- The status response includes lock state; the calendar UI displays a student-facing notice and disables Sync for the blocked student.
- Finalization verifies ownership and clears the lease only after stale-event reconciliation succeeds.
- Hard reset clears any lease.
- Static validation passed. No live multi-student race test or Google Calendar operation was performed.

## Corrected protocol (December 2026)

- The first batch claims the lease before it writes any events.
- Every batch verifies and renews the matching owner/session/batch-count lease while holding the same ScriptLock used for event writes.
- Finalization acquires one ScriptLock, rechecks ownership and completion of every batch inside that critical section, reconciles stale app-managed events, and only then removes the lease. There is no ownership-check/reacquire gap.
- A failed frontend sync attempts an owner-checked abort. Abort removes only that session's lock and batch metadata; it does not delete calendar events. A later successful sync reconciles partially written app-managed events.
- Abandoned leases expire after 15 minutes; each accepted batch renews the lease.
- The UI polls the dedicated lock-status endpoint every 15 seconds while connected. It disables a second sync from either student or another tab while a lease is active.
- Lock status polling uses a read-only status action and does not run calendar provisioning or sharing operations.
- Static build includes a dedicated protocol check (`scripts/verify-calendar-sync-lock.mjs`).

## Deployment order

1. Replace the Apps Script project source with `Google_Apps_Script_Backend.gs` and save it.
2. Deploy a new version of the existing Apps Script Web App. Keep the existing deployment URL and Script Properties, including `NETLIFY_API_SECRET`, unchanged.
3. Deploy the complete Netlify project from this ZIP to the existing site, preserving its environment variables.
4. Have both students reload the site and open Calendar. Confirm the lock notice clears when no sync is active.
5. Perform a controlled two-student test: Student A starts sync; Student B should see the notice and disabled Sync within approximately 15 seconds. Student A completes; Student B's Sync should become available after the next poll.

Do not run a hard reset for this update. It is a code-only deployment and does not require calendar deletion, database setup, or changes to encryption settings.
