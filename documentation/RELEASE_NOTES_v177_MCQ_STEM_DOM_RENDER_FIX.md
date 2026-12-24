# v177 — Daily MCQ stem DOM rendering fix

- Changed the question statement output from a paragraph to a dedicated block element with explicit visibility, height, overflow and display settings.
- Prioritised the stored `stem` field and retained compatibility with alternate/legacy field names and nested payloads.
- Added a clear alert when the statement is genuinely absent, rather than silently showing answer options alone.
- Preserved difficulty labels, options, answer selection, scoring, explanations, Error Lab, and checklist completion.
- Bumped the approved CSS asset query and service-worker cache version to avoid stale deployed assets.

Validation: `npm run build` passed all project static and regression tests. No live Netlify, Gemini, Apps Script, or device-browser requests were made.
