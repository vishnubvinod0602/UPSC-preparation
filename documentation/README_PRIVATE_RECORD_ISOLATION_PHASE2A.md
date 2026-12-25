# UPSC CSE Study Group — Phase 2A: Server-side private-record isolation

## What this release changes

The Apps Script `listRecords` action now applies access filtering on the server:

- A student receives only records whose `OwnerId` matches that authenticated student's Telegram ID.
- `masterplan` records remain readable by both authenticated students as the explicitly shared record category.
- Admin status does not grant read access to another student's private records.
- Existing save/update/delete ownership checks remain in place.
- The storage diagnostic and Sheet1 inspection remain available.

## Important security boundary

This is the server-side access-isolation stage only. It does **not** yet replace the shared passphrase or create separate cryptographic encryption keys. Existing AES-GCM ciphertext remains encrypted with the current passphrase-derived key. Do not remove the passphrase, change `KDF_SALT`, or run a bulk migration in this release.

## Deployment order

1. Back up the Google Spreadsheet (already completed by the project owner).
2. In the existing Apps Script project, replace the code with `Apps_Script_Storage_Isolation.gs`.
3. Save, then Deploy → Manage deployments → Edit the existing Web App → New version → Deploy. Keep the same URL, execution identity, and access permissions.
4. Do not run `setupDatabase()`.
5. Test the website using Student 1 and Student 2 separately:
   - Each student should see their own private progress/mock/PYQ/revision records.
   - Each student should not receive the other student's private records.
   - Both should still see the shared `masterplan` record, if one exists.
   - Each student should be able to create and retrieve their own test record.
6. Only after those tests pass should the project proceed to Phase 2B key-envelope implementation.

## No data migration in Phase 2A

This release does not alter, re-encrypt, delete, or move any spreadsheet rows. It changes only which rows `listRecords` returns to each authenticated account.

## Phase 2B prerequisites

Before replacing the passphrase system, implement and test:
- Per-student random AES-256-GCM data keys.
- A distinct shared-plan key.
- Per-device key envelopes encrypted using HKDF-derived wrapping keys from WebAuthn PRF output.
- New-device enrollment and device revocation.
- Student-initiated, admin-approved recovery that does not expose private plaintext keys to the admin.
- A staged migration that decrypts legacy records on the owning student's trusted device, re-encrypts them, verifies counts and decryptability, and preserves old ciphertext for rollback.

WebAuthn authentication success alone is not encryption. PRF output must be requested during each credential assertion and used locally to derive the wrapping key; never send or store raw PRF output.
