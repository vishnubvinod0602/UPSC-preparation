# v90 — Google Sheets 50,000-character cell limit

## Root cause
The encrypted master-plan payload (expanded syllabus + 108-day schedule) exceeded Google Sheets' 50,000-character per-cell limit. The backend previously wrote the full ciphertext into one cell, so `updateRecord` failed even though the Apps Script request itself succeeded.

## Fix
- Added an `EncryptedRecordChunks` sheet, created automatically on first use.
- Ciphertext over 45,000 characters is split into ordered chunks, each safely below the Google Sheets cell limit.
- The main EncryptedRecords row stores a small versioned chunk marker; `listRecords` reassembles the ciphertext before returning it to the existing client decryption flow.
- Existing unchunked records remain readable without migration.
- `updateRecord` replaces prior chunks under the existing script lock; `deleteRecord` removes associated chunks.
- Increased backend encrypted-record validation ceiling to 4.5 MB while keeping IV validation unchanged.
- Service worker cache bumped to v90.

## Deployment required
This fix changes `Google_Apps_Script_Backend.gs`. Deploy the updated Apps Script backend as a new version, then reload the webapp. The first successful large save creates the chunk sheet automatically. No existing records need manual splitting.

## Validation
- `npm run build` passed.
- Static validation checked 145 project files, including Apps Script syntax, frontend API mappings and calendar sync-lock protocol.
- No live Google Sheets write was performed in this environment.
