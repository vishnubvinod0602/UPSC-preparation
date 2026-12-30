# Production Release v328

## Corrective changes
- Increased the per-account Gemini diagnostic probe output budget from 16 to 128 tokens so short responses from models with nonzero internal reasoning budgets are less likely to be classified as truncated.
- Kept Gemini diagnostics tied to the configured `GEMINI_MODEL`; no hardcoded model override was introduced.
- Classified `output_truncated` as a warning requiring a probe/model check, not as proof that the API key is invalid. HTTP 200 without usable text is still not marked healthy.
- Added the API release version to the health response and a dashboard check so administrators can detect stale deployments/service-worker clients.
- Expanded storage mismatch evidence to show expected and actual header names, without exposing student record values or encryption metadata.
- Preserved Netlify security headers and added regression coverage for the deployed-release check.
- Advanced the service-worker cache to v328.

## External configuration still requiring administrator action
- Gemini HTTP 429 quota responses require quota/billing availability in the corresponding AI Studio projects. Code cannot grant quota.
- Add any missing distinct Gemini keys in Netlify if six independent accounts are intended. The app detects the actual number and does not require six by default.
- If `SentNotifications` headers differ from the expected schema, back up the spreadsheet and inspect the expected/actual header evidence. No automatic header rewrite is performed because changing column labels without confirming existing column semantics could mislabel historical notification data.
- Confirm the Netlify deployment reports API release `1.0.328` and that the live document response includes the configured security headers.

## Verification
- Full `npm run build` regression suite passed.
- Static validation checked 481 project files.
- No live external service requests were made by the build.
