# UPSC Study Website v280 — Question Bank Save Validation Fix

## Fix

The Netlify API encrypted-record validator now accepts `questionbank`, matching the existing Apps Script allowlist and the encrypted record type sent by the administrator Current Affairs JSON publisher. The validator continues to require a non-empty ciphertext and IV and retains its size limits. This resolves the v279 mismatch that caused `saveRecord` to return `Incomplete encrypted record.` for an otherwise valid question-bank catalogue record.

## Files changed

- `netlify/functions/api.mjs` — added `questionbank` to the encrypted-record allowlist.
- `scripts/test-v280-questionbank-save-validation.mjs` — regression test verifies the frontend save type, Netlify allowlist, Apps Script allowlist, and ciphertext/IV validation.
- `public/sw.js` — bumped shell cache to v280.
- `package.json` — version 1.0.280 and build includes the new regression test.

## Deploy

1. Replace the repository contents with this v280 source.
2. Deploy the Netlify site so the updated `netlify/functions/api.mjs` is live.
3. No Apps Script code or spreadsheet migration is required for this specific fix; the Apps Script backend already accepts `questionbank`.
4. Sign in as the administrator and retry publishing the Current Affairs JSON bank. Confirm the publish status says it succeeded and the bank appears in the published list.

## Validation boundary

Run `npm run build` before deployment. This source-level fix does not claim that a live Netlify or Apps Script deployment has been performed from this workspace. Existing encrypted records and encryption keys are not modified.
