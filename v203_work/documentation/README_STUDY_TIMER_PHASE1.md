# Study Timer — Phase 1

This release adds server-controlled individual and shared timers.

## Behaviour
- One individual timer per Telegram account.
- One shared timer for both approved students. Either student can start, pause, resume or end it.
- The shared timer is stored once and logged once, avoiding double-counting in combined totals.
- State survives browser refreshes and device changes because active state is stored in Apps Script Script Properties.
- Completed sessions are appended to `StudyTimerSessions`; the sheet is created on first completed session.

## Deployment
1. Deploy the canonical complete backend at `backend/apps-script/Google_Apps_Script_Backend.gs` as a new version of the existing Apps Script Web App. `Apps_Script_Storage_Isolation.gs` is not the deployable backend. Do not run `setupDatabase()`.
2. Deploy the full project to the existing Netlify site.
3. Sign in as each student and open **Study timer**. Test individual start/pause/resume/end.
4. Start the shared timer from one account, verify it appears on the other account, then pause/resume/end from either account.

No encryption, passkey, KDF salt, or existing record data is changed.
