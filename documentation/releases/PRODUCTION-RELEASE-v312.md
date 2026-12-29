# v312 — Longer Daily GS generation and multi-key Gemini failover

- Increased the Daily Gemini GS MCQ generation wall-clock budget from 28 seconds to 60 seconds.
- Increased per-request timeout ceiling from 24 seconds to 58 seconds, bounded by the shared 60-second deadline.
- CSAT generation window is unchanged.
- Multi-key rotation was already supported by the shared key wrapper; this release documents and regression-tests it explicitly. Configure `GEMINI_API_KEY` (primary), `GEMINI_API_KEY_BACKUP` (first backup), and `GEMINI_API_KEYS` as comma- or newline-separated additional backup keys. All unique configured keys are attempted in order on retryable authentication, quota, rate-limit, timeout and transient provider failures.
- No API key values are stored in source, logs, or browser code. Do not commit actual keys.
- Netlify platform function execution limits may still cap a 60-second generation attempt depending on the account/function runtime. If the platform terminates the function sooner, use a background/async generation architecture; the code cannot override provider/platform hard limits.
