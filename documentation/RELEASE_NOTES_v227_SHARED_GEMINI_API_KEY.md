# v227 — Shared Gemini API key for GS and CSAT

- GS and CSAT now use the exact same server-side `GEMINI_API_KEY` environment variable.
- `GEMINI_CSAT_API_KEY` is not read or required.
- `GEMINI_CSAT_MODEL` is now an optional model override; when unset, CSAT uses `GEMINI_MODEL`.
- The production health endpoint requires only `GEMINI_API_KEY` and `GEMINI_MODEL` for Gemini configuration.
- The `.env.example` and deployment documentation describe the shared-key setup.
- The service-worker cache was advanced to v227 so deployed clients refresh the release.
- Existing 40-question GS/CSAT banks, historical duplicate guards, 10-question student sets, CSAT category distribution, historical banks and non-CSAT-day mini-practice are retained.

Validation: `npm run build` passed, including static project validation and the complete regression suite. No live Netlify, Apps Script, or Gemini service requests were made.
