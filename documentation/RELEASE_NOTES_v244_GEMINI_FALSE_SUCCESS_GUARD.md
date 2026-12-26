# v244 — Gemini false-success notification guard

- A rejected or stale `saveGeminiMcqPool` response is no longer logged as a successful generation.
- The scheduler requires a fresh exact-bank read-back confirming exactly 40 rows and the complete 8/8/8/8/8 category/difficulty mix before activation or Telegram completion.
- A prior `notified` checkpoint no longer bypasses the exact-bank verification path. Notification deduplication remains handled by the sent-notification claim.
- Added `test-gemini-false-success-v244.mjs` to the production build regression suite.

This patch does not alter Gemini model availability or quota. HTTP 429/503 failures remain retryable; it prevents them or stale saves from being represented as successful bank completion.
