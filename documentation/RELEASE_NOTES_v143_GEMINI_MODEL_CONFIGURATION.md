# Release v143 — Gemini model configuration

- Sets the Gemini primary model through server-side environment configuration.
- Keeps the existing four-candidate, 22-second failover and per-student quota reservation behavior.
- Model-specific permission/entitlement errors can allow the next configured fallback to run; generic API-key authentication failures still stop immediately.
- Advances the service-worker cache to v143.

Model IDs and fallback configuration are intentionally not published in this release note. Configure them only in Netlify private environment-variable settings. Confirm model access and usable quota in the same Google AI Studio/Gemini API project. No live Gemini API request is performed by this package build.
