# UPSC CSE Two-Student Study Group — Netlify + Telegram OIDC

Netlify-ready starter for a two-student UPSC tracker. It uses Telegram OpenID Connect for login, a separate Telegram bot for group notifications, a private Google Sheet accessed only by a service account, and browser-side AES-GCM encryption for record contents.

**This is implementation code, not a deployed or production-audited service.** Complete configuration and run the smoke tests below with dummy data before entering real study records.

## A. Telegram Login bot — already configured in BotFather
Use the Client ID and Client Secret shown in BotFather. Keep the Client Secret private.

Register these exact values (you said you have added them):
- Trusted Origin: `https://upscvishnuprep.netlify.app`
- Redirect URL: `https://upscvishnuprep.netlify.app/.netlify/functions/auth-callback`

## B. Netlify environment variables
In Netlify: **Site configuration → Environment variables**. Add the following variables. Do not put secrets in frontend files or send them in chat.

| Variable | Value / purpose |
|---|---|
| `TELEGRAM_OIDC_CLIENT_ID` | Client ID from the Login Widget |
| `TELEGRAM_OIDC_CLIENT_SECRET` | Client Secret from the Login Widget |
| `TELEGRAM_REDIRECT_URI` | `https://upscvishnuprep.netlify.app/.netlify/functions/auth-callback` |
| `ALLOWED_TELEGRAM_IDS` | The two approved numeric Telegram user IDs, comma-separated |
| `ADMIN_TELEGRAM_ID` | Vishnu's numeric Telegram user ID; must be one of the two |
| `SESSION_SECRET` | Random secret, minimum 32 bytes; generate with `openssl rand -base64 48` |
| `GOOGLE_SPREADSHEET_ID` | ID from the private Google Sheet URL |
| `GOOGLE_SERVICE_ACCOUNT_JSON_B64` | Base64-encoded service-account JSON |
| `TELEGRAM_NOTIFY_BOT_TOKEN` | Token for the separate notification bot |
| `TELEGRAM_GROUP_CHAT_ID` | Numeric chat ID of the private group |

After changing environment variables, trigger a new deploy so functions receive them. A blank-value template is included as `.env.example`; do not commit real values.

## C. Google Sheet
Create one spreadsheet and share it only with the service account's `client_email` as Editor. Do not share the Sheet with the study partner. Enable Google Sheets API in the Google Cloud project. Base64-encode the complete service-account JSON key before setting `GOOGLE_SERVICE_ACCOUNT_JSON_B64`.

## D. Telegram notification bot
Add the separate notification bot to the private Telegram group and allow it to send messages. Set its token and the group's numeric chat ID in Netlify. The login bot and notification bot have different roles.

## E. Deploy
Import this folder/repository into Netlify. Build command: `npm run build`; publish directory: `public`; functions directory: `netlify/functions`. Node 20+ is recommended. The scheduled function is configured for every five minutes; confirm scheduled-functions availability on your Netlify plan.

## F. First smoke test
1. Deploy after adding all required variables.
2. Open the site and sign in with each of the two allowlisted Telegram accounts.
3. Confirm a third Telegram account is rejected.
4. Create, edit, and delete a dummy record for each student; verify each can modify only their own.
5. Test the notification bot from the admin panel.
6. Confirm both students can see the shared records and neither has direct Google Sheet access.
7. Confirm both browsers use the same strong encryption passphrase; store a recovery copy securely.

## Security and limitations
- The server validates Telegram OIDC signature, issuer, audience, expiry, nonce, state, and PKCE, then applies a two-ID allowlist.
- Session cookies are HttpOnly and Secure. API permissions are enforced server-side.
- Record contents are encrypted in the browser with AES-GCM/PBKDF2; backend storage contains ciphertext. Loss of the shared passphrase means records cannot be decrypted.
- The app has not been end-to-end integration-tested or independently security-audited. Test with dummy records first. Concurrent edits, operational rate limits, backup/recovery, and Netlify plan limits need review before production use.
