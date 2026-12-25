# v219 — Separate Gemini API credentials for GS and CSAT

- Preserved `GEMINI_API_KEY` for GS question generation and PIB current-affairs grounding.
- Routed the dedicated CSAT scheduler to `GEMINI_CSAT_API_KEY`; CSAT never falls back to the GS key.
- Added optional `GEMINI_CSAT_MODEL`, falling back to the existing `GEMINI_MODEL` only for model selection, not credentials.
- Added the CSAT key to API health checks and the environment template.
- Updated deployment documentation and regression tests.
- No frontend, Apps Script, or spreadsheet schema changes.
