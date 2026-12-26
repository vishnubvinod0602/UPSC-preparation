# UPSC Study Website – Production Release v261

## Included
- Complete website source, Netlify Functions, Apps Script backend, deployment configuration and existing features.
- High-contrast login-page typography correction from v260.
- Gemini model audit logging for both GS and CSAT generation.
- The actual selected model (including a fallback model) is recorded in the `GeminiModelUsed` column in the `GEMINI_MCQ_LOGS` sheet and shown in the Admin Gemini Activity Log.
- Existing question-bank uniqueness, scheduling, quota backoff, mock timer auto-submit/retry, session recovery and dashboard preservation changes.

## Validation
- `npm run build` passed on the source before release metadata was incremented.
- The build includes static implementation validation and the full project regression suite, including `test:gemini-model-log`.
- ZIP integrity is checked after packaging.

## Deployment requirements
- Deploy the Netlify site and Functions from this release.
- Deploy the matching `backend/apps-script/Google_Apps_Script_Backend.gs` to the Apps Script Web App and update/redeploy the Web App version.
- Preserve the existing Netlify environment variables and Apps Script secrets; do not commit live secrets to this ZIP.
- Confirm the Apps Script deployment is accessible to the Netlify server and that the Gemini API key/quota are valid.

## Verification boundary
Local build, static and regression checks do not prove live Netlify, Apps Script, Gemini, Telegram, spreadsheet permissions, or end-to-end user flows. Perform a live smoke test after deployment.
