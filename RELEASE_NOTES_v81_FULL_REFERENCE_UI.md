# v81 — Full Reference UI Redesign

## Scope
- Rebuilt the authenticated application shell around the supplied teal UPSC reference: full-width teal masthead, gold emblem and Parliament silhouette, dark teal grouped sidebar, light workspace, white rounded panels and teal action styling.
- Reworked the dashboard grid for five KPI cards, preparation overview, performance trend, three-column insights/subject accuracy/MRI summary, and preserved the additional preparation roadmap and feature hub below the reference fold.
- Applied a consistent teal/white visual system to all existing feature pages, forms, tables, cards, notices and authentication screens.
- Added Resources, Question Bank launchpad and Help & Support pages. Added sidebar shortcuts to the existing performance trends, root-cause analytics and topic-level weak-area analytics.
- Kept existing study records, authentication/passkey code, Netlify functions, Apps Script backend, API names and data schema unchanged.

## New navigation
- Resources: links to official UPSC, NCERT, ePathshala, PIB, PRS, Union Budget, RBI and ISRO sources.
- Question Bank: launches existing PYQ, GS mock, CSAT and Error Lab workflows; it does not fabricate question content.
- Performance Trends, RCA Insights and Topic-wise Analysis: deep links into existing evidence-based analytics.
- Help & Support: in-app guidance for analytics, passkey access, record loading, recovery and privacy.

## Validation performed
- `node scripts/validate-build.mjs` — passed.
- `node scripts/verify-calendar-sync-lock.mjs` — passed.
- CSS parsed with tinycss2 — no parse errors.
- Verified new tab IDs, navigation targets and new stylesheet/assets are present.
- Confirmed backend and Netlify function source files were not modified.

## Not performed
- No live login, Netlify deployment, Apps Script request, Telegram test or real-user browser test was performed.
- Pixel-level screenshot certification is not claimed. Compare a fresh authenticated 1648×928 browser screenshot against the supplied reference after deployment.
