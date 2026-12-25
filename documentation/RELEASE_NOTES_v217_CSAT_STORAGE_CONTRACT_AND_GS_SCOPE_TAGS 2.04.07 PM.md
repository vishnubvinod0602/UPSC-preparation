# v217 — CSAT storage contract and structured GS syllabus validation

- Fixed the CSAT generator-to-storage contract: generated full (10-question) and mini (4-question) challenge shapes are now explicitly marked with `bankMode`.
- Added a shared pre-persistence validator in Netlify and retained independent Apps Script validation.
- Apps Script now accepts the normalized flattened question list while verifying it matches the nested passage questions exactly; it also supports legacy partitioned challenge records.
- Fixed legacy-bank audit mode inference using the bank marker and challenge structure, rather than relying only on a missing `miniMode` field.
- Replaced keyword-only GS scope screening with required structured `syllabusArea` tags in the Gemini response schema and per-question validation against the planner's allowed syllabus areas.
- Added regression tests for full and mini storage contracts, wrong-mode rejection, flattened/nested consistency, legacy audit inference, and GS syllabus-area mismatch.
- Updated service-worker cache to v217.
