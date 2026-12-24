# Release v144 — Private Gemini fallback configuration

- Removes fallback model identifiers and the configured fallback list from the public environment template and documentation.
- Keeps the fallback list exclusively in Netlify's private environment-variable settings; the server reads it at runtime.
- Removes the selected model identifier from successful API responses.
- Replaces aggregated fallback errors with a generic candidate count and provider status, so configured model identifiers are not disclosed through browser errors, API logs, or Login Bot alerts.
- Preserves the four-candidate failover, 22-second generation budget, server-side API key handling, quota reservation/commit/release flow, and existing study website features.
- Advances the service-worker cache to v144.

Configure the fallback value privately in Netlify. Do not commit it to source, documentation, frontend assets, logs, or API responses. Confirm that each configured model is enabled for the Google API project and has usable quota. Static tests do not verify live provider access.
