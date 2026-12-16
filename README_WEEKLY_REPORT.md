# UPSC CSE Weekly Report — deployment

## What this adds
- Website tab: **Weekly report** with up to 8 weeks of saved report history.
- Automatic statistics-only snapshot generation from each student's own unlocked/decrypted records when `refreshAll()` runs.
- Both the current week-to-date and previous completed Monday–Sunday week are refreshed.
- Netlify Scheduled Function posts the previous completed week to the Telegram group every Monday at **07:00 Asia/Kolkata**.
- Telegram delivery uses the existing `TELEGRAM_NOTIFY_BOT_TOKEN` and `TELEGRAM_GROUP_CHAT_ID`. The timer bot remains separate and unchanged.

## Report contents
Study days, progress entries, unique topics covered (count only), MCQ attempted/correct/wrong/accuracy, GS mock count and average, CSAT practice and mock counts, PYQ and revision counts, error-log count, weak subjects (only when at least 10 MCQs are recorded for that subject and accuracy is 65% or lower), subject focus, and timer hours.

No personal notes, question text, explanations, answer content, or raw encrypted records are copied into the weekly report snapshot or Telegram message. The snapshot sheet stores aggregate statistics only.

## Deployment steps

### 1. Update Google Apps Script
1. Open the Apps Script project currently used by the website.
2. Replace the existing `Apps_Script_Storage_Isolation.gs` source with the same-named file from this ZIP (or copy the additions into the active source if your project is split across files).
3. Save.
4. Deploy → Manage deployments → Edit the existing Web App deployment → select **New version** → Deploy.
5. Keep the existing spreadsheet ID and `NETLIFY_API_SECRET` unchanged. Do not run `setupDatabase()` and do not change `KDF_SALT`.

The new `WeeklyReportSnapshots` sheet is created automatically on first use. No manual sheet creation is required.

### 2. Update Netlify website
1. Replace the matching files in your existing repository with the files in this ZIP:
   - `public/index.html`
   - `netlify/functions/api.mjs`
   - `netlify/functions/weekly-report.mjs` (new)
   - `netlify.toml`
2. Commit/push and deploy on Netlify.

### 3. Environment variables
No new environment variables are required. Keep these existing variables unchanged:
- `APPS_SCRIPT_URL`
- `NETLIFY_API_SECRET`
- `TELEGRAM_NOTIFY_BOT_TOKEN`
- `TELEGRAM_GROUP_CHAT_ID`

Do not change `TELEGRAM_TIMER_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, session secrets, passkeys, KDF salt, or encryption settings.

## First-run and ongoing behaviour
- Each student must sign in and unlock their encrypted records at least once after deployment. This creates their snapshots.
- The site refreshes snapshots whenever the student's records are refreshed after unlock. Each student sees only their own report history in the website; the combined Telegram group report shares aggregate statistics only. Opening **Weekly report** lets the student view report history; **Generate / refresh my report** refreshes both the current week and previous completed week.
- The scheduled message includes whichever student snapshots exist for the completed week. On the website, each student can view only their own weekly report; the scheduled group message combines aggregate statistics for both students. If a student has not unlocked/refreshed the site during that week, the group message clearly indicates that a snapshot is missing.
- The first automatic report is sent on the next Monday at 07:00 IST after deployment and snapshot generation. Because study records are encrypted in each student's browser, each student must sign in and unlock the website after recording study activity so the browser can save that week's aggregate snapshot before the scheduled send. It is not backfilled for a Monday 07:00 run that has already passed.
- Netlify cron is configured as `30 1 * * 1` UTC, which is Monday 07:00 in India (Asia/Kolkata).
- The function skips a week after successful delivery using a sent marker in `AppMeta`, preventing normal duplicate weekly posts.

## Test before relying on the schedule
1. Deploy the Apps Script new version.
2. Deploy the Netlify changes.
3. Each student should sign in separately, unlock their records, and open **Weekly report**.
4. Confirm each student can see their own snapshot and cannot see the other student's private weekly history.
5. In Netlify → Functions, confirm `weekly-report` is deployed. Use Netlify's function test/invoke facility if available, or wait for the Monday schedule.
6. Confirm the Telegram group receives the weekly summary.

## Important
The scheduled function cannot decrypt browser-encrypted study records. This design intentionally computes each student's aggregate snapshot in their authenticated browser and stores only limited report statistics in Google Sheets. The website endpoint filters report history by the signed-in student's Telegram ID; only the server-to-server scheduled delivery action can read both students' aggregate snapshots. The Telegram message is a combined summary, not a copy of private records.
