# Release v142 — Four-model Gemini failover

- Fixed the v141 model cap: it previously sliced the candidate list to two total models.
- Supports one primary Gemini model plus up to three configured fallbacks.
- Uses one 22-second overall deadline and a 4.5-second timeout per model; each model is tried once in sequence so later fallbacks are not starved by repeated retries against an overloaded model.
- All model attempts share one quota reservation. Failed generation releases the reservation; only a validated successful MCQ set is committed.
- Configure `GEMINI_FALLBACK_MODELS` as up to three comma-separated model IDs, each confirmed in the same AI Studio project.

Static tests do not establish live Gemini model availability or quota.
