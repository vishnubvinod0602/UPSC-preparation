# v82 — Full application UI refresh

- Refined the authenticated studio shell with a richer deep-teal navigation system, cleaner active states, warm-neutral workspace canvas, consistent spacing, and more legible responsive surfaces.
- Elevated dashboard KPI cards, preparation overview, trend panels, insight cards, subject accuracy, and MRI summary while retaining their existing live data targets.
- Applied a shared design language to the existing feature pages, forms, tables, resources, question hub, and help surfaces.
- Presentation-only change: preserved all existing feature panes, tab IDs, navigation handlers, forms, actions, backend/API mappings, records, encryption, passkey/WebAuthn authentication, session handling, and sign-out behavior.
- No login method was added, removed, bypassed, or replaced. Authentication screens and their styles are intentionally not targeted by the new authenticated-only stylesheet.
- Validation: `npm run build` and existing static checks.
- Not live-tested: passkey login, backend calls, and production browser rendering.
