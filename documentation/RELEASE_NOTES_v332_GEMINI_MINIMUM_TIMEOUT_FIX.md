# v332 Gemini SDK minimum timeout correction

- Corrected Google GenAI SDK HTTP timeout configuration to never pass a manually configured deadline below 10 seconds, matching the API's minimum accepted deadline.
- Added a regression test that injects a fake SDK client, supplies a 2-second timeout, and verifies that the SDK receives at least 10,000 ms.
- Kept the existing shared generation deadline and REST fallback behavior unchanged.
- Validation: full `npm run build` passed locally. Live Gemini API calls were not made as part of the build.
