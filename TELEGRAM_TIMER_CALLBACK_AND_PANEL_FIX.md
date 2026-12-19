# Telegram timer callback and panel fixes (v34)

## Changes
- Timer and admin callback queries are acknowledged immediately after webhook-secret, group, sender, and callback validation, before Apps Script work begins.
- Callback failures are acknowledged when possible; processing failures produce a group notice that warns the action may already have been processed and recommends checking status before retrying.
- Timer panel setup now updates the previously posted panel instead of posting a duplicate on every setup run. If Telegram reports that the saved message is no longer editable/found, setup posts a replacement and saves its message ID.
- Panel message IDs are stored in Apps Script Script Properties per group chat ID. The new Apps Script actions are admin-only and validate chat/message IDs.
- Static build validation now checks callback acknowledgement ordering and panel reuse/persistence.
- Service-worker cache version is v34.

## Deployment
1. Deploy the updated `Google_Apps_Script_Backend.gs` as a **new Apps Script web-app version**. Keep the existing deployment URL and `NETLIFY_API_SECRET` unchanged. Do not run database setup and do not change encryption salts.
2. Deploy the complete project to Netlify.
3. Sign in as the Telegram administrator and run **Post timer buttons to Telegram group** once. This updates the existing panel when its message reference is available, or creates and records a replacement.

No live Telegram, Apps Script, or group requests were made during static validation.
