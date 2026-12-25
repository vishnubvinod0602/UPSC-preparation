# v221 — Production Gemini configuration audit

- Verified CSAT generation uses `GEMINI_CSAT_API_KEY` and requires `GEMINI_CSAT_MODEL`.
- Verified CSAT does not fall back to the GS API key or GS model.
- Updated the health endpoint to report missing `GEMINI_MODEL` and `GEMINI_CSAT_MODEL` in addition to both API keys.
- Corrected `.env.example`: `GEMINI_CSAT_MODEL` is required and never falls back to `GEMINI_MODEL`.
- Preserved 429 handling: the CSAT generator stops model hopping on 429 and schedules a background retry using the provider's Retry-After where available.
