# v205 — CSAT Content Validation and Clean Release Package

## Fixes
- Changed CSAT concept-note validation from a character threshold to a minimum of 180 words.
- Changed each comprehension-passage validation to 180–260 words, matching the generation prompt.
- Enforced the same word-count rules in both Netlify generation validation and Apps Script bank persistence validation.
- Added regression tests for valid passage lengths and rejection of undersized concept notes/passages.
- Removed the stale nested `v203_work/` directory from the release archive.
- Advanced the service-worker cache to `upsc-studio-shell-v205`.

## Deployment
1. Deploy the complete v205 ZIP to the existing Netlify site.
2. Replace `backend/apps-script/Google_Apps_Script_Backend.gs` in the existing Apps Script project and deploy a new web-app version.
3. Keep existing environment variables, secrets, Gemini key, Telegram settings and Apps Script configuration.

Live provider, spreadsheet and notification behaviour still requires a post-deployment integration test.
