# v304 — Netlify build test-version alignment

The latest Netlify log showed the build progressed past the v297 calendar test and failed at `scripts/test-question-bank-import-v270.mjs`, which still expected package version 1.0.301. A repository-wide scan found two additional stale assertions in the v293 JSON/calendar and v296 checklist tests. All three stale assertions now expect 1.0.304, matching package.json.

No application behavior, student records, spreadsheet data, calendar events, or backend integrations were changed.
