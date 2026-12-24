# v190 — Persistent question-by-question Daily MCQ history

## Changes
- Preserves unlimited repeated practice from the published 40-question bank introduced in v189.
- Every submitted 10-question batch now saves a private, encrypted question-by-question attempt snapshot in the student's existing progress record.
- Each saved question includes the full question stem, four options, selected answer, correct answer, correctness, concept, difficulty and explanation.
- Adds a **My saved Daily MCQ attempt history** panel to the Daily MCQ page. It groups attempts by submitted batch and displays each question, the student's answer, the correct answer and explanation.
- History is loaded from the authenticated student's saved records, not browser session state, so it remains available after logout and login on another device.
- Older batch records remain visible with their score; the UI explains that individual answers cannot be reconstructed for attempts made before this release.
- Existing Error Lab logging, readiness scoring, question bank contents, bank claims and student isolation are preserved.

## Verification boundary
- Static build and regression tests validate the persistence payload and history renderer.
- Live persistence across logout/login still requires deployment and an end-to-end test against the configured Netlify and Apps Script services.
