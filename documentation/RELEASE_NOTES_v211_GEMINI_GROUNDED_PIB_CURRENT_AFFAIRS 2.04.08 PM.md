# v211 — Gemini Google Search grounded PIB current affairs

## Changes
- Removed all direct PIB archive and RSS retrieval from the GS current-affairs preparation path.
- Replaced it with a Gemini `generateContent` request using the Google Search grounding tool.
- Prompt restricts source discovery to official `pib.gov.in` releases dated 1 January 2026 through the selected planner date.
- Accepts a release only when its exact HTTPS press-release URL is also present in Gemini grounding metadata and its host/path is an official PIB press-release page.
- Uses the grounding result title, the model-extracted publication date, and a concise source summary as context for the GS question-generation request.
- Rejects non-PIB URLs, ungrounded URLs, invalid/out-of-window dates, duplicate releases, short summaries, and insufficient verified PIB sources.
- Scheduler passes the configured Gemini API key and model to the source-discovery step.
- Updated service-worker shell cache to v211.
- Added regression tests for Google Search tool invocation, PIB host/path enforcement, grounding metadata matching, date-window filtering, quota failures, and fail-closed behaviour.

## Important limitation
Google Search grounding can only return sources it discovers and exposes in grounding metadata for that request. It cannot guarantee exhaustive retrieval of every PIB release since 1 January 2026. The scheduler deliberately fails closed if fewer than four distinct official PIB sources are verified; it does not silently substitute other sources.

## Verification
- `npm run build` passed.
- The tests use mocked Gemini responses; no live Gemini or Google Search grounding request was made.
