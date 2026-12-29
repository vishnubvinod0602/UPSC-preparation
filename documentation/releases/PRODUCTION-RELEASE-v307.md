# v307 — Checklist read-back normalization

The failed save can occur when Google Sheets returns the Date column as a JavaScript Date object rather than the ISO string used by the request. The save/read-back comparison now normalizes Date cells to yyyy-MM-dd in the Apps Script timezone and normalizes boolean cells consistently. Existing records are preserved; no cleanup/deletion occurs during save. Deploy Apps Script and Netlify together. No live spreadsheet write was performed.
