# UPSC Study Website v302 — Gemini syllabus quality hardening

## Changes
- Strengthened the generation prompt so each 40-question GS bank covers the selected planner subject's examinable subtopics instead of repeating a narrow concept.
- Explicitly distinguishes a daily subject bank from full-syllabus coverage across the 144-day plan and revision/mock activities.
- Strengthened post-generation validation: each question's syllabus tag must be supported by its stem/concept/explanation, explanations must be instructional (minimum 80 characters), and concept metadata must be meaningful.
- Existing checks remain: exactly 40 questions, four distinct options, one valid answer index, difficulty/category distribution, duplicate stem detection, and PIB grounding when configured.
- Added focused syllabus validation regression tests.

## Deployment
Deploy Netlify source. No Apps Script or spreadsheet migration is required for these generation/validation changes.

## Verification limits
Focused Node validation tests and JavaScript syntax checks were run. Full project build and live Gemini generation were not run in this environment; real-world correctness still requires review of generated samples and official syllabus/PYQ comparison. No live deployment was performed.
