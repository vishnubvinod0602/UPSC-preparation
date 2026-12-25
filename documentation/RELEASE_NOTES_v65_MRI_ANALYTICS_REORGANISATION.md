# Release v65 — MRI corrections, navigation organisation and analytics

Base: `UPSC-Prelims-Preparation-Studio-v64-MRI-PDF-Layout-Fix(2).zip`

## Changes
- Fixed MRI edit-state handling so the original scheduled test code is restored when editing a saved evaluation and retained when the record is updated.
- Kept saved test date, test name and paper values authoritative when loading an existing MRI record.
- Cleared the edit-only test-code state when an edit is saved or cancelled.
- Renamed the MRI history action to **Print / Save PDF** to accurately describe the existing browser print workflow. No external MRI form site or Render worker is used.
- Added MRI analytical indicators: weighted overall accuracy, separate GS/ART and CSAT accuracy, last-three-test averages, latest score movement, average recorded test time and most frequent root cause.
- Grouped existing navigation destinations under Plan & Learn, Practice & Review, Analyse & Track, and Account & Administration. Existing tab IDs and handlers are retained.

## Preservation
This release is based on the supplied v64 archive. It does not intentionally remove study modules, records, Apps Script operations, Netlify functions, authentication, calendar functionality, Telegram mini-app functionality, or existing analytics.

## Verification performed
- `npm run build` — passed.
- `scripts/validate-build.mjs` — passed.
- `scripts/verify-calendar-sync-lock.mjs` — passed.
- `node --check` for all JavaScript and MJS files — passed.
- Inline JavaScript syntax checks — passed.
- Navigation target audit — 19 destinations, 19 unique IDs, no missing tab panes.
- MRI code invariants checked statically.

## Not performed
- No live Netlify deployment test.
- No live Google Apps Script / Google Sheets request.
- No browser-based visual or interaction test.
- No test against actual historical student records.
- PDF output still uses the browser's print dialog; it is not a direct binary PDF download.

Deploy only after backing up the live data and testing the updated ZIP in a staging deployment.
