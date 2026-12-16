# Read-only storage diagnostic

This patch investigates why the migration preflight sees zero encrypted rows.
It does not migrate, rewrite, delete, or decrypt records.

## What it reports
- Whether the configured Apps Script spreadsheet can be opened.
- Names of tabs and whether required tabs exist.
- Last-row and data-row counts for required tabs.
- Whether the expected header row matches.
- Encrypted-record counts by record type and master-plan row count.
- Whether the existing KDF_SALT metadata key is present (not its value).
- Spreadsheet timezone.

It does not return the spreadsheet ID, student IDs, record contents, ciphertext,
IVs, passkey identifiers, KDF salt value, or any secret.

## Deployment — do this in order
1. Keep your spreadsheet backup and current production site.
2. In the existing Apps Script project, replace the script with
   `Apps_Script_Storage_Diagnostic.gs`. Keep the existing `NETLIFY_API_SECRET`
   Script Property unchanged. Do not run `setupDatabase()`.
3. Save, then Deploy → Manage deployments → edit the existing Web App
   deployment → New version → Deploy. Preserve the existing deployment URL,
   execution identity, and access setting.
4. Replace the corresponding files in the existing Netlify repository with
   this ZIP's project contents and commit. Netlify will deploy the new
   admin-only endpoint.
5. Sign in as the admin, open the site, and run the **Storage diagnostic**
   action when it appears in the admin security/migration area.

If the existing page does not show the action after deployment, do not guess
or run any reset/setup action; report that the endpoint deployed but the UI
control is not present. A later UI patch will add it safely.

## Safety
- Do not run `setupDatabase()`.
- Do not change `KDF_SALT`.
- Do not alter or delete any spreadsheet rows.
- Do not remove the existing passphrase.
- This diagnostic is admin-only and read-only.
