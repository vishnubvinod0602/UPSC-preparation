# Telegram Study Mini App — v40 implementation fixes

This release corrects the v39 integration defects and hardens the Mini App.

## Corrections

- Added the authenticated `getTelegramDailyPlan` API route used during Mini App startup.
- Corrected checklist toggle arguments so date and task ID are separate Apps Script arguments.
- Timer transitions now return `changed`, prior status and prior elapsed time from inside the same Apps Script lock that changes timer state. Group start/end announcements are sent only for actual transitions, avoiding duplicate/racing announcements.
- Partner progress queries are restricted to the current Asia/Kolkata date. Student names resolve from configured display names, the current authenticated Telegram profile, or Telegram group-member lookup when available; safe Student 1/2 fallbacks remain.
- Mini App API calls have request timeouts, an initialization retry control, authoritative timer refresh, and periodic personal/partner checklist refresh.
- Timer changes now distinguish a successful timer save from a failed Telegram announcement.
- Weekly report snapshots preserve checklist-history availability, and the group report warns when checklist history could not be loaded.
- Service-worker shell cache is versioned to v40.

## Deployment

1. Deploy the complete v40 project to Netlify.
2. Replace the canonical Apps Script deployment source with the updated `Google_Apps_Script_Backend.gs` and deploy a new web-app version. This is required because timer transition metadata and weekly report metadata changed.
3. Keep existing environment variables and the existing spreadsheet. No student display-name environment variables are used.
4. Do not change `KDF_SALT`, spreadsheet ID, or `NETLIFY_API_SECRET`; do not run `setupDatabase()`.
5. No Telegram webhook change is required for these fixes. The existing Mini App URL and separate scheduled group reminders remain in place.

## Validation boundary

The release is checked by static build validation, syntax checks, API contract assertions, and ZIP integrity. Live Telegram, Netlify, Apps Script, cookie, and Google Sheets behavior must still be verified after deployment.


## Student display names (v41 update)
Each student can open **Settings** in the Telegram Mini App and edit their own display name. The name is stored in the existing Apps Script metadata sheet, keyed to the verified Telegram user ID. It is used in partner progress and timer start/end announcements. No `TELEGRAM_STUDENT_1_NAME` or `TELEGRAM_STUDENT_2_NAME` environment variables are needed. If a student has not customized a name, the verified Telegram account name is used as the fallback.
