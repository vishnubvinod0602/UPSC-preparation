# Telegram Mini App v42 — persistent group launch panel

- The group launch panel explicitly instructs both students to open the study Mini App from the group.
- The panel button uses the Telegram Mini App deep link (`https://t.me/<bot>?startapp=study`), which opens the app inside Telegram.
- Admin setup reuses and edits the existing panel message instead of posting duplicates.
- After creating/updating the panel, setup attempts to pin it in the group. Pinning is best-effort; if the bot lacks pin permission, setup still succeeds and returns a clear warning.
- To pin successfully, make the timer bot a group administrator with permission to pin messages, then run **Study Timer → Post timer buttons to Telegram group** again.
- Student display names remain editable in Mini App Settings; no name environment variables are required.

## Deployment
1. Deploy the complete v42 project to Netlify.
2. No Apps Script backend change is required for this group-panel-only update; retain the v41 Apps Script deployment.
3. In Telegram group settings, grant the timer bot permission to pin messages.
4. Sign in as the admin and run **Study Timer → Post timer buttons to Telegram group**.
5. Confirm that the existing launch panel is updated and pinned.

Static implementation validation only. No live Telegram, Netlify or Apps Script calls were made.
