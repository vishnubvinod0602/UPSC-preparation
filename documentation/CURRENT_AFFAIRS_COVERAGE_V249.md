# Current Affairs coverage schedule (v249)

The daily GS Current Affairs fallback selects its source publication window by the generation date in India Standard Time. Both endpoints are inclusive and the source search is restricted to official PIB press releases whose exact URLs are present in Gemini Google Search grounding metadata.

| Generation month | Inclusive PIB publication window |
|---|---|
| December 2026 | 1 January 2026 – 31 January 2026 |
| January 2027 | 1 February 2026 – 30 June 2026 |
| February 2027 | 1 June 2026 – 30 September 2026 |
| March 2027 | 1 September 2026 – 31 January 2027 |
| April 2027 | 1 January 2027 – 31 March 2027 |

Overlaps in June 2026, September 2026 and January 2027 are intentional. No coverage window is inferred for other generation months; the scheduler fails closed with a configuration error rather than silently using a different period. The source lookup is one Gemini Google Search grounding request per bank. Quota failures remain retryable under the existing quota backoff.

This schedule changes source discovery only; it does not change the 40-question bank limit, uniqueness checks, question mix, date-specific bank identity, or GS-before-CSAT gate.
