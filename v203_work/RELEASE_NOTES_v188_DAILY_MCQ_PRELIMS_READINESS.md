# v188 — Daily MCQs integrated into Prelims Readiness

- Added a distinct **Daily Gemini MCQ accuracy** readiness component.
- Each fully submitted 10-question daily MCQ set now saves an independent encrypted progress record containing bank ID, planner date/day, set number, attempted, correct, wrong and score.
- Opened, incomplete or unsubmitted sets do not contribute to readiness.
- Daily MCQ records are excluded from the existing topic/sectional MCQ component to avoid double counting.
- Daily MCQ accuracy enters the readiness index after at least 30 decided questions (three complete sets).
- The readiness model now has nine components with weights totalling 100: GS full mocks 30, topic/sectional MCQ 10, daily Gemini MCQ 5, syllabus 10, revision 10, PYQ 15, standalone MRI 15, error correction 3, study consistency 2.
- Existing checklist completion, MCQ question bank, Gemini generation/retrieval, bank mapping, student claims, admin reset and Error Lab behavior are preserved.
- Student MCQ retrieval remains spreadsheet-only and does not invoke Gemini.
