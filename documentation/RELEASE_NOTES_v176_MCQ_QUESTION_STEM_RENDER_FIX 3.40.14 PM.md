# v176 — Daily MCQ question statement rendering fix

- Expanded question-statement extraction to support current Gemini schema, legacy question records, snake_case aliases, and nested payload wrappers.
- Made the question statement block explicitly visible and readable, with approved navy/blue accent styling.
- Replaced the prior subtle/ambiguous empty-stem fallback with a clear missing-statement warning so malformed records cannot appear as options-only questions.
- Preserved difficulty labels, options, answer selection, 10-question submission, scoring, explanations, Error Lab and checklist completion flows.

Validation: `npm run build` passed all static implementation and regression tests. No live Gemini, Apps Script, Netlify or device-browser requests were made.
