# v119 — Browser responsiveness fix

## Root cause addressed
The passkey-recovery camera cleanup used a MutationObserver attached to the entire document subtree and watched every `class` attribute change. Normal dashboard navigation and UI state changes could therefore trigger camera cleanup unnecessarily, even when the camera scanner was not active.

## Changes
- Observe only the admin panel whose visibility controls the recovery QR scanner.
- Stop the camera only when that specific panel becomes hidden and a camera stream is actually active.
- Make camera cleanup idempotent and avoid redundant video class/stream mutations.
- Preserve passkey recovery, QR scanning, camera release on page hide/unload, and all existing dashboard features.

## Validation
- `node scripts/validate-build.mjs` passed.
- `node scripts/verify-calendar-sync-lock.mjs` passed.
- `node scripts/verify-calendar-event-manifest.mjs` passed.
- `node --check netlify/functions/api.mjs` passed.
- No live browser, Netlify, Telegram, or Google Calendar test was performed.
