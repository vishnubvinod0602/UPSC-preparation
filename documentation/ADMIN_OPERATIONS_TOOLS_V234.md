# Administrator Operations Tools — v234

## Access and security
- The Admin Command Centre is visible only after the authenticated session reports `isAdmin === true`.
- The new `getAdminOperationsOverview` action is independently protected twice: Netlify `requireAdmin(event)` and Apps Script `requireAdmin_(user)`.
- The overview returns aggregate counts and sheet metadata only. It does not return student identifiers, answers, encryption keys, or Drive file contents.
- Existing reset, Gemini log, passkey, calendar and reminder controls remain in place.

## New controls
1. **Refresh overview** — aggregate PYQ counts, mock attempt counts, configured sheet presence and Drive configuration status.
2. **Spreadsheet structure diagnostic** — invokes the existing read-only `storageDiagnostics` action.
3. **Gemini logs** — opens the existing admin-only generation log viewer.
4. **Mock summary** — refreshes submitted and in-progress counts.
5. **Manual Drive import** — requires an explicit confirmation and invokes the existing import endpoint. Dashboard refresh never scans Drive. Drive source files are read-only; validated JSON questions are appended to the website repository.

## Deployment
1. Back up the current Netlify and Apps Script projects.
2. Deploy the `v234/` directory to Netlify.
3. Update Apps Script with `backend/apps-script/Google_Apps_Script_Backend.gs` and `backend/apps-script/appsscript.json` from the same release.
4. Deploy a new Apps Script Web App version.
5. Preserve existing environment variables and spreadsheet IDs.
6. Sign in with the configured administrator account and open **Admin Command Centre**.

## Validation
Run `npm run build`. The build includes `scripts/test-admin-operations-tools.mjs` and the full existing regression suite. Local tests do not replace live staging verification.

## Important
No Drive folder scan is performed automatically. The folder must remain shared with the Apps Script execution identity as Viewer. The importer currently handles the documented JSON source format; it does not convert PDFs or Google Docs.
