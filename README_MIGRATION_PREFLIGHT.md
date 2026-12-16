# Migration Preflight (Read-only)

This release adds an admin-only diagnostic panel to the existing Phase 1B site. It does not migrate, rewrite, delete, or export study records. It refreshes records through the existing listRecords API, checks locally decrypted rows and ownership metadata, and performs two fresh WebAuthn authentications to compare SHA-256 digests of the device PRF output. Raw PRF bytes remain in browser memory only and are cleared after hashing.

## Deploy
1. Replace the matching files in the existing GitHub repository with this project folder while preserving structure.
2. Commit and wait for Netlify deployment. No Apps Script changes or environment-variable changes are required for this diagnostic.
3. Sign in as admin, unlock with the existing passphrase, and run **Encryption migration preflight**.

## Safety
- No spreadsheet write API is called by the preflight panel.
- No encryption key, passphrase, PRF output, or decrypted study payload is included in the report.
- The report explicitly marks private-record server-side isolation as NOT READY because the current `listRecords` action returns all encrypted rows to both approved accounts.
- A passing report is not authorization to migrate. Implement and test backend access isolation, shared-plan key distribution, device key wrapping, and recovery before any migration.
- Keep the original spreadsheet backup, passphrase, KDF salt, and existing ciphertext unchanged.
