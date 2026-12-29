# UPSC Study Website v294 — Admin Command Center calendar controls

## Changes
- Moved **Clear old website schedule** and **Clear old Google Calendar schedule** into the main Admin Command Center dashboard.
- Added a dedicated **Clear old study schedules** maintenance card with separate explanations and buttons for the website calendar and Google Calendar.
- Moved the shared calendar-maintenance status message alongside these controls so success and error feedback is visible in the Admin Command Center.
- Removed the destructive clear buttons from the Study Calendar tab. Normal Google Calendar account registration and **Sync now** remain in Study Calendar.
- Kept both existing confirmation prompts, administrator checks, backend authorization and data-preservation behavior unchanged.
- Rotated the service-worker cache to `upsc-studio-shell-v294` so deployed clients fetch the updated interface.

## Where to find it
Sign in as Admin → **Admin Command Center** → dashboard home → **Clear old study schedules**.

## Verification
- `npm run build` passed, including all existing regression tests and the new v294 placement/uniqueness/action-wiring test.
- The two controls have unique IDs and remain connected to their original handlers.
- The Study Calendar tab retains normal Google Calendar sync controls but no longer contains the schedule-clear buttons.
- No live Netlify deployment, Apps Script deployment, website schedule deletion or Google Calendar deletion was performed.

## Deployment
- Deploy this ZIP to Netlify.
- No Apps Script redeployment is required for this UI-only relocation if v293's backend clear action is already deployed.
- After deployment, sign in as Admin and open the Admin Command Center dashboard.
