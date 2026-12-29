# UPSC Study Website v267 — Shared GS/CSAT Gemini Context Fix

- Both scheduled generators now construct their shared MCQ context through the same canonical normalization logic.
- `date` and `revisionDate` are always the same validated ISO India date for a generation run.
- Planner context is accepted only for a matching date with a valid integer day 1–108 and non-empty subject/focus.
- Otherwise both generators use the explicit day-0 daily Current Affairs fallback with non-empty subject and focus.
- CSAT's GS-bank gate now uses the identical normalized context, preventing GS/CSAT pool-key mismatches.
- No validation bypass; invalid date input fails early with a clear scheduler-context error.

Build and regression checks are recorded separately after execution. Live Apps Script/Netlify verification is still required after deployment.
