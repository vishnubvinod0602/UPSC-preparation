# UPSC Study Website v162

## Daily Concept MCQ interface
- Displays all 10 questions in the verified batch on one scrollable page.
- Students select one answer per question and submit the complete set once.
- Submit remains disabled until all 10 questions have an answer.
- After submission, shows each correct answer, concept, explanation and misconception feedback.
- Calculates score and accuracy for the batch.
- Incorrect answers are encrypted and saved to the student's private Error Lab.
- The next verified 10-question batch can be loaded after submitting the current batch.

## Profile menu
- Strengthened dropdown stacking and overflow behavior so the profile menu can render above the dashboard.
- Retains Profile & Settings, Help & Support and Sign Out actions.
- Retains keyboard navigation, Escape handling, outside-click close and focus handling.

## Validation
- `npm run build` passed, including static validation, inline-script syntax, MRI/CSAT, calendar, readiness and Gemini MCQ regression tests.
- No live Netlify, Google Apps Script, Gemini or Telegram requests were made during validation.
