# v185 — Admin daily MCQ progress reset

- Added an Admin Command Centre control to reset one student's completed daily MCQ claims for a selected planner date and plan day.
- Reset is protected at both the Netlify session layer and Google Apps Script (`requireAdmin_`).
- Only matching rows in `GEMINI_MCQ_CLAIMS` for the selected student and resolved published bank are removed.
- Shared questions in `GEMINI_MCQ_POOL`, other students' claims, scores, and Error Lab records are preserved.
- The action requires confirmation and reports the number of claims/questions reset.
- Added static regression assertions for the UI, API authorization, and scoped spreadsheet deletion.
