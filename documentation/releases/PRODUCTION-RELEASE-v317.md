# UPSC Study Website v317 — Independent Google AI Studio Account Failover

## Gemini account pool
The server now treats every configured API key as an independent Google AI Studio account credential and attempts them in order:
1. `GEMINI_API_KEY` — primary account
2. `GEMINI_API_KEY_BACKUP` — backup account 1
3. Each comma/newline-separated key in `GEMINI_API_KEYS` — backup accounts 2 onward

Optional `GEMINI_API_ACCOUNT_LABELS` supplies safe display labels in the same order. Labels are descriptive only; the application cannot identify the Google account owner from an API key.

## Reliability and diagnostics
- GS scheduler uses one shared 60-second deadline across all account attempts and model fallbacks.
- CSAT scheduler and GS scheduler use the same independent account pool.
- Admin health response reports account count and safe account labels/slots, never API key values.
- Successful generation logs record the account label/slot and number of accounts attempted, never the secret key.
- Existing legacy environment variable names remain compatible.
- Duplicate key values are deduplicated while preserving order.
- Existing question validation, uniqueness, bank persistence and activation safeguards are unchanged.

## Configuration matching the requested setup
```dotenv
GEMINI_API_KEY=YOUR_PRIMARY_ACCOUNT_KEY
GEMINI_API_KEY_BACKUP=YOUR_BACKUP_1_ACCOUNT_KEY
GEMINI_API_KEYS=YOUR_BACKUP_2_KEY,YOUR_BACKUP_3_KEY,YOUR_BACKUP_4_KEY,YOUR_BACKUP_5_KEY
GEMINI_API_ACCOUNT_LABELS=Primary,Backup 1,Backup 2,Backup 3,Backup 4,Backup 5
```

All secrets must be configured in Netlify server-side environment variables, not in frontend files or committed source.

## Verification
- Complete `npm run build` and the existing regression chain passed.
- Gemini rotation tests passed with six distinct account credentials.
- Shared 60-second deadline regression passed.
- Apps Script syntax validation passed.
- No live Google AI Studio account/quota requests were made; live failover must be verified after deployment.
