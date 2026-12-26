# v171 — Approved CSS design alignment

- Added the supplied `upsc_prelims_preparation_studio.css` to `documentation/design-reference/` as the approved visual reference.
- Added a scoped design adapter using its navy, blue, light-blue, green, purple, gold and cyan palette.
- Applied the approved palette to the authenticated website dashboard and Telegram Mini App while preserving existing grid geometry, navigation behavior, page components and mobile breakpoints.
- Updated Telegram Mini App header/background colors to match the approved palette.
- Advanced the service-worker cache and precached the new stylesheet.
- Added a regression test for stylesheet loading, design tokens, cache version and Mini App Daily MCQ read-only messaging.
- No backend, MCQ generation, scoring, authentication, or checklist data contracts were changed.
