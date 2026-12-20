# v125 — workspace menu setter scope fix

## Reported issue
The deployed browser reported `Uncaught ReferenceError: setWorkspaceMenuOpen is not defined` from the responsive navigation handler.

## Root cause and fix
The workspace menu state function was declared as a classic-script top-level function, while later navigation handlers referenced it as an unqualified identifier. The function is now explicitly assigned to `window.setWorkspaceMenuOpen`, and all call sites (dashboard tab switching, sidebar toggle, initial responsive setup, breakpoint listener, and resize/orientation synchronization) call that explicit global property. This makes the shared function reference unambiguous across script blocks.

## Data and service safety
No authentication, passkey, student record, MRI record, schedule, Google Calendar event, Telegram bot, Apps Script, or environment setting was changed.

## Validation
Static project checks are run for this package. Live Netlify/browser/Telegram/Google services are not contacted by these checks.
