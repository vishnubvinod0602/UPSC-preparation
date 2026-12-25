# v222 — Gemini model column in admin logs

- Added a `GeminiModelUsed` column to `GEMINI_MCQ_LOGS`.
- Existing log sheets are migrated in place by adding the new header; prior log rows remain intact and display a blank model value.
- GS generation success/retry events now include the selected GS model.
- CSAT generation success/retry events now include the dedicated CSAT model.
- Admin Gemini activity table now displays a `Gemini model used` column.
- Log retrieval returns the new `geminiModel` field and reads nine columns.
- Updated service-worker cache to v222.
