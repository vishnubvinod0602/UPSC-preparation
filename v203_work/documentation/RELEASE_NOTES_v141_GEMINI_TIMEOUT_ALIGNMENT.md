# Release v141 — Gemini fail-safe execution-time alignment

- Bounded the complete MCQ generation flow to a 22-second wall-clock budget.
- Limited each Gemini request to 5 seconds and each model to two attempts.
- Limited the configured route to one primary plus one fallback model, so fallback is not starved by a long retry chain.
- Aligned abandoned Apps Script quota reservation expiry to 90 seconds, safely beyond the maximum request budget.
- Preserved one reservation across primary retries and fallback; the API commits only after a complete validated set and releases it on failure.
- No database reset, student-record migration, or secret changes.

Static build/regression tests only; live Gemini, Netlify, Apps Script and browser behaviour remain to be verified after deployment.
