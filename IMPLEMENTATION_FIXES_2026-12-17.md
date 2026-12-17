# Implementation fixes — 17 December 2026

This release applies static code corrections only. No live website, Telegram, Apps Script deployment, spreadsheet, or destructive operation was tested.

## Corrections

1. **MRI record validation:** Added `mri` to the Netlify API record-type allowlist so MRI saves and updates are accepted by both validation layers.
2. **Privacy-safe two-student comparison:** Added an encrypted `groupstats` snapshot containing only agreed aggregate counters and averages. Each student publishes their own snapshot; Apps Script exposes only the latest aggregate snapshot per student, while all underlying private records remain owner-filtered. The comparison shows an awaiting state until the other student publishes a snapshot. Generic record creation/update cannot be used to alter group snapshots.
3. **Migration preflight:** Corrected the stale privacy claims. The report now clearly states that it audits only the signed-in student's private records plus shared masterplan and aggregate snapshots; it is not a whole-database audit. Added `groupstats` to known record types.
4. **Record reset failure handling:** Added target-sheet preflight, per-sheet error capture, partial/failure results, audit status/details, and Telegram reporting of partial failures. Authentication, passkeys, KDF salt and configuration remain outside reset targets. Spreadsheet deletion is not atomic; partial completion is explicitly reported.
5. **Telegram reminder duplication:** Added a lock-protected claim operation before sending a scheduled reminder. Concurrent invocations cannot both claim the same key; stale claims can be reclaimed after ten minutes, and successful sends are marked sent.

## Static validation

- Netlify function JavaScript syntax checks.
- Apps Script JavaScript syntax check.
- Dashboard inline JavaScript syntax check.
- HTML ID uniqueness check.
- ZIP archive integrity check.

Live behaviour remains unverified and must be tested in a staging deployment before production use.
