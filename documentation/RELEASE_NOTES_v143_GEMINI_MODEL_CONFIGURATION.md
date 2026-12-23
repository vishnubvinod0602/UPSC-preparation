# Release v143 — Gemini model configuration

- Sets `gemini-4-hydrogen` as the default primary model.
- Configures ordered fallbacks: `gemini-4-neon`, `gemini-3.8-flash`, and `gemini-3.5-flash-lite`.
- Keeps the existing four-candidate, 22-second failover and per-student quota reservation behavior.
- Model-specific 403 permission/entitlement errors now allow the next configured fallback to run; generic API-key authentication failures still stop immediately.
- Advances the service-worker cache to v143.

Before deployment, confirm model access and usable quota in the same Google AI Studio/Gemini API project. Neon may not be available on every plan. No live Gemini API request is performed by this package build.
