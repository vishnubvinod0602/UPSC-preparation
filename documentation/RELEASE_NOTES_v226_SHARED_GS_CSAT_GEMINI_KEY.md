# v226 — Shared Gemini API key for GS and CSAT

- Routed both GS and CSAT question generation through the same server-side `GEMINI_API_KEY`.
- Removed `GEMINI_CSAT_API_KEY` from runtime requirements, health checks and `.env.example`.
- Retained `GEMINI_MODEL` for GS and `GEMINI_CSAT_MODEL` for CSAT, so model selection can remain independent while credentials are shared.
- Kept the shared key exclusively in Netlify environment variables; no key is exposed to frontend code or Apps Script.
- Updated regression tests and deployment documentation.
