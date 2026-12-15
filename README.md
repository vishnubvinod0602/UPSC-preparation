# UPSC CSE Two-Student Study Group — Netlify + Telegram OIDC

This is the Netlify-compatible conversion of the existing tracker. It uses:
- Telegram OpenID Connect login bot (separate bot)
- Telegram notification bot (separate bot; sends to one shared Telegram group)
- Netlify Functions for authentication, API, and scheduled notifications
- One private Google Spreadsheet as the database
- Browser-side AES-GCM encryption for study-record contents

## Important limitations / setup status
This is deployment code, not a deployed website. No bots, spreadsheet, Netlify site, or credentials have been connected or tested from this package. The Google Sheet must remain private and be shared only with the Google service account as Editor. Do not share it with the study partner.

## 1. Create the private Google Sheet
Create a blank Google Spreadsheet. Copy its spreadsheet ID from its URL.
Create a Google Cloud service account, enable Google Sheets API, create a JSON key, and share the spreadsheet with the service account's `client_email` as Editor. Do not share it with either student.

Base64-encode the complete service-account JSON file before adding it as an environment variable:
- macOS/Linux: `base64 -w 0 service-account.json`
- PowerShell: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("service-account.json"))`

## 2. Netlify environment variables
Set these in Site configuration → Environment variables. Never put secrets in frontend files.

Required:
- `TELEGRAM_OIDC_CLIENT_ID` — Client ID from BotFather for the LOGIN bot
- `TELEGRAM_OIDC_CLIENT_SECRET` — Client Secret from BotFather for the LOGIN bot
- `TELEGRAM_REDIRECT_URI` — exact callback URL, e.g. `https://YOUR-SITE.netlify.app/.netlify/functions/auth-callback`
- `ALLOWED_TELEGRAM_IDS` — exactly two numeric Telegram user IDs, comma-separated
- `ADMIN_TELEGRAM_ID` — Vishnu's numeric Telegram user ID; must be one of the two above
- `SESSION_SECRET` — random secret of at least 32 bytes, e.g. `openssl rand -base64 48`
- `GOOGLE_SPREADSHEET_ID` — spreadsheet ID
- `GOOGLE_SERVICE_ACCOUNT_JSON_B64` — base64 of service-account JSON
- `TELEGRAM_NOTIFY_BOT_TOKEN` — token for the NOTIFICATION bot
- `TELEGRAM_GROUP_CHAT_ID` — numeric ID of the private Telegram group, usually a negative number for a supergroup

## 3. Telegram OIDC bot setup
In @BotFather → My Bots → select LOGIN bot → Login Widget:
- Switch to OpenID Connect login if prompted.
- Add the exact Netlify site origin, e.g. `https://YOUR-SITE.netlify.app`
- Add the exact redirect URI from `TELEGRAM_REDIRECT_URI`
- Copy Client ID and Client Secret to Netlify environment variables.

The notification bot is not used for login. Add only the notification bot to the private group. Give it permission to send messages. It does not need permission to read all group messages.

## 4. Deploy
Upload this project folder to a Git repository and import it in Netlify, or deploy with Netlify CLI. Build command can be `npm run build`; publish directory `public`.
After the first deploy, copy the assigned `*.netlify.app` URL and configure the OIDC origin + callback URI in BotFather, then set the matching environment variables and redeploy.

## 5. Telegram IDs
Both users must provide their numeric Telegram user IDs to the administrator through a trusted channel (they can retrieve the ID from an established Telegram user-ID lookup bot). Do not use usernames as allowlist identifiers. Add the two IDs to `ALLOWED_TELEGRAM_IDS`; set Vishnu's ID in `ADMIN_TELEGRAM_ID`.

## 6. Google Sheet access
The service account needs Editor access to the sheet. The partner does not. The backend accesses Sheets using service-account credentials held only in Netlify environment variables.

## 7. Encryption
The study-record payloads are encrypted in each browser with AES-GCM using a shared passphrase and PBKDF2. Both students must use the same strong passphrase. The backend stores ciphertext only. Keep an offline recovery copy; loss of the passphrase means records cannot be decrypted.

## 8. Notification schedule
The Netlify scheduled function checks the admin-configured schedule every five minutes (Asia/Kolkata) and posts to the configured private group. The admin panel can change daily, CSAT, revision, and mock reminders. The group receives the same messages; do not put sensitive individual progress in group notifications.

## 9. Local development
Install Node.js 20+, then:
```bash
npm install
npx netlify dev
```
Set the environment variables in a local `.env` file (never commit it). The scheduled function can be invoked manually in development.

## 10. Security notes
- Telegram OIDC ID tokens are verified against Telegram's JWKS; issuer, audience, expiry, nonce, state, and PKCE are checked.
- API calls use a signed, HttpOnly, Secure session cookie.
- Server-side allowlist and admin checks are enforced.
- Do not publish credentials, `.env`, service-account JSON, or bot tokens.
- Before using real study data, perform a deployment smoke test with non-sensitive dummy records.
