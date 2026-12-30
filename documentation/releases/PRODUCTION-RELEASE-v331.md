# Production release v331 — Gemini SDK regression correction

## Fixed
- Updated the CSAT shared-bank quota test to mock the Google GenAI SDK boundary rather than `globalThis.fetch`. The installed SDK uses its own HTTP transport, so the previous REST-only mock did not intercept the SDK request.
- Preserved the expected behavior: HTTP 429 stops model hopping and returns `GEMINI_RATE_LIMITED` with the scheduled retry delay.
- Added a narrow SDK injection seam for deterministic tests. The production default remains the official `@google/genai` SDK; REST fallback remains available when the package cannot be loaded.
- Updated the fallback regression test to explicitly force the missing-SDK path, so it is deterministic even when `@google/genai` is installed.

## Verification
- `npm run build` passed in the local Node environment after the correction.
- No live Gemini API, cache, Netlify, Apps Script, Telegram, Sheets or Calendar requests were made.
- A package-lock file could not be generated because the npm registry connection timed out. Dependency vulnerability remediation remains outstanding and requires the complete `npm audit` JSON report plus a lockfile.
