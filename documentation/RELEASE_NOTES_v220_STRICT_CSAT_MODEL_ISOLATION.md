# v220 — Strict CSAT model isolation

- CSAT generation now requires `GEMINI_CSAT_MODEL`.
- Removed fallback to `GEMINI_MODEL`; the GS model selection is never used for CSAT.
- Missing CSAT model configuration returns a clear configuration error instead of silently selecting the GS model.
- CSAT continues to require `GEMINI_CSAT_API_KEY`; there is no GS-key fallback.
- Added regression coverage for dedicated CSAT key and model isolation.

Netlify must define both `GEMINI_CSAT_API_KEY` and `GEMINI_CSAT_MODEL`, then deploy a new version.
