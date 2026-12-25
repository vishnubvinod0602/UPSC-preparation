# UPSC Prelims Studio v229 — CSS Responsive Quality Release

## Scope
- Adds a final, scoped CSS quality layer after the approved design layer.
- Reduces excess dashboard whitespace and fixed card heights.
- Makes dashboard grids and cards fluid at tablet and mobile breakpoints.
- Adds safe minimum-width handling for workspace children and form controls.
- Makes wide tables scroll within their own containers.
- Preserves login, Telegram Mini App, question generation, GS/CSAT logic, APIs, and storage.
- Rotates the service-worker shell cache to v229 and precaches the new stylesheet.

## Files changed
- `public/dashdark/upsc-v229-responsive-quality.css` (new)
- `public/index.html` (loads new CSS last)
- `public/sw.js` (v229 cache + stylesheet precache)
- `scripts/test-css-architecture.mjs` (checks layer order, cache and responsive rules)

## Deployment
1. Deploy the contents of this `v229` project folder to the existing Netlify site.
2. Do not replace or reset the existing Google Sheet/database.
3. No Apps Script deployment or Gemini key change is required; this is a CSS/service-worker release.
4. After deploy, refresh the site. If installed as a PWA, close and reopen it once so the v229 service worker activates.

## Validation
Run `npm ci` then `npm run build`. This validates project build and the full existing regression suite, including CSS architecture, GS/CSAT, MCQ generation, routing, and backend tests. Visual rendering should still be checked on real 320px, 375px, 768px, 1024px and desktop viewports after deployment.
