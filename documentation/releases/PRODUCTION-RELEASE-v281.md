# UPSC Study Website — Production Release v281

## Fix: encrypted question-bank save rejected as too large

The v280 Netlify API validator still capped encrypted ciphertext at 90,000 characters, while the Apps Script backend already accepted up to 4,500,000 characters and stores large ciphertext in 45,000-character chunks to respect Google Sheets cell limits. A typical imported Current Affairs bank can exceed 90 KB after encryption, causing `saveRecord` to fail with `Encrypted record is too large or invalid.`

### Changes
- Aligned the Netlify API ciphertext limit with Apps Script at 4,500,000 characters.
- Kept IV validation (maximum 100 characters) and required encrypted fields intact.
- Preserved Apps Script chunked storage (45,000-character chunks).
- Updated the Apps Script syntax-check fixture to match the production backend.
- Added a regression test proving a 300 KB encrypted `questionbank` record is accepted and records above 4.5 MB are rejected.
- Bumped package and service-worker cache versions to v281.

### Deployment
1. Replace the GitHub repository contents with this v281 release.
2. Deploy the Netlify site.
3. No Apps Script redeployment is required for this particular fix; the production Apps Script backend already has the 4.5 MB validation and chunked-storage implementation.
4. Sign in as administrator and verify the imported question bank appears in the shared Question Bank.

### Important note about the previous failed attempt
The front-end currently publishes the active Current Affairs bank to the dedicated Apps Script bank sheet before saving its encrypted catalogue record. Therefore, the reported error may have occurred after the question bank itself was already activated. Before re-uploading, check the administrator's published-bank list and/or the active Current Affairs bank status. If the bank is already present and students can access it, do not re-upload it; deploy v281 and verify the catalogue entry after refreshing.

Build and regression tests are run locally. This release has not been deployed to the live Netlify site.
