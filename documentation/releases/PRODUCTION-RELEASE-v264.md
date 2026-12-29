# UPSC Study Website v264 — Gemini backup API key

## Change
Added server-side Gemini API key failover for the shared GS and CSAT generation pipeline.

## Netlify environment variables
Set these under Netlify → Site configuration → Environment variables:

- `GEMINI_API_KEY` — primary Google AI Studio key.
- `GEMINI_API_KEY_BACKUP` — independent backup Google AI Studio key.

Optional:
- `GEMINI_API_KEYS` — comma/newline-separated additional keys, attempted after primary and backup.

GS question generation, CSAT question generation and PIB Google Search grounding all use the same ordered key list. When a key returns an invalid-key, permission, quota/rate-limit, timeout or temporary service error, the operation retries with the next configured key. Validation/content errors do not rotate keys.

Keys remain server-side; they are not embedded in HTML, browser JavaScript, Apps Script source, logs or API responses. The health endpoint reports Gemini configured when at least one valid key value is present.

## Deployment
1. Add `GEMINI_API_KEY_BACKUP` in Netlify before deploying (keep the primary key too).
2. Deploy this v264 ZIP.
3. Trigger a GS scheduler run, then a CSAT run after the GS bank is complete.
4. Confirm successful generation and Apps Script logs. Do not share API keys in chat or commit them to source control.

## Validation
`npm run build` passed, including the existing project regression suite and new primary/backup rotation tests.
No live Gemini request was made during this local validation. Configure two independently working keys to verify real provider failover after deployment.
