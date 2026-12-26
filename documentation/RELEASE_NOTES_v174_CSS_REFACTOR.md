# v174 — CSS cascade and cache refactor

- Consolidated the four foundation/theme stylesheets into `upsc-foundation.bundle.css`.
- Consolidated v81/v82/v84 dashboard styles into `upsc-dashboard.bundle.css`.
- Preserved original stylesheet source order and the original cascade boundaries relative to inline styles.
- Kept runtime visibility and approved design layers separate because they load at later points in the document cascade.
- Updated main website and Telegram Mini App approved stylesheet cache-busting versions to v174.
- Updated service-worker cache name and precache list to v174.
- Kept original source CSS files in the project for traceability and rollback.

Validation: project build/regression tests and stylesheet syntax checks passed. Visual browser/device regression testing and live deployment testing were not performed in this environment.
