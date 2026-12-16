# Migration Preflight Diagnostic Correction (Read-only)

This update corrects the previous preflight's ambiguous failure reporting.

## What changed
- The `listRecords` API now fails loudly if Apps Script does not return a `records` array; it no longer silently converts a malformed response into an empty list.
- The preflight compares the fresh API record count with the record count already loaded in the unlocked dashboard. A mismatch stops the check and reports both counts rather than treating the data as missing.
- Network and server errors include the API action and HTTP status where available.
- PRF repeatability is split into two separate user-initiated button clicks. This avoids relying on a second WebAuthn prompt after asynchronous work has consumed the original browser user activation.
- The first PRF digest is held only in page memory until the second check. Raw PRF bytes are cleared after hashing; neither output is sent to the server or persisted.

## Deploy
1. Replace the matching files in the existing GitHub repository with this project folder, preserving structure.
2. Commit and wait for Netlify deployment.
3. No Apps Script update, spreadsheet change, or environment-variable change is required.
4. Sign in as admin and unlock with the existing passphrase.
5. Click **Run record checks + first PRF test**. If the record API matches the dashboard, complete the passkey prompt.
6. Then click **Confirm PRF repeatability** and complete the second passkey prompt.
7. Share the resulting report text, omitting any personal identifiers if shown.

## Safety
- This is a read-only diagnostic. It does not write, migrate, delete, or re-encrypt records.
- Keep the original passphrase, KDF salt, spreadsheet, and backup unchanged.
- Private-record server-side isolation remains a mandatory blocker. A passing diagnostic does not authorize migration or passphrase removal.
