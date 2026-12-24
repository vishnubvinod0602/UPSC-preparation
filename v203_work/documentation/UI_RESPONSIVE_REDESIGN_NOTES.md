# Responsive UI rebuild — 17 December 2026

The sign-in screen layout has been rebuilt with fluid sizing and explicit overflow protection. The changes are CSS-only in `public/index.html`; authentication handlers, IDs, application modules, API calls, Apps Script, encryption settings, and stored data logic are unchanged.

## Changes
- Fluid desktop split layout uses `minmax(0, ...)` columns to prevent intrinsic-width overflow.
- Tablet layout retains two columns only while there is sufficient room.
- Mobile layout stacks the story/countdown and sign-in panel vertically.
- Countdown date, number, journey steps, footer labels, sign-in button and status text can wrap on narrow screens.
- Short desktop viewports receive compact vertical spacing.
- Uses `100svh` with normal content growth to avoid fixed-height clipping on mobile browsers.
- Clips horizontal overflow at the document boundary and hides optional Netlify badge overlays that can cover the sign-in action.
- Preserves reduced-motion accessibility.

## Static validation
- Dashboard inline JavaScript syntax checked with Node.js.
- All Netlify function JavaScript syntax checked with Node.js.
- Apps Script source syntax checked with Node.js after copying the `.gs` file to a `.js` check file.
- 276 HTML IDs checked; no duplicates.
- Viewport meta tag present.
- ZIP integrity checked after packaging.

No live browser, Telegram, Netlify, Apps Script, or Google Sheets testing was performed.
