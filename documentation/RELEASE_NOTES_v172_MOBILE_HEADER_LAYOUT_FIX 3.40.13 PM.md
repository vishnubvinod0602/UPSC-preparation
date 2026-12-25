# v172 — Mobile dashboard header and navigation repair

## Fixes
- Prevented the profile controls from overlapping the Prelims countdown on narrow phone screens.
- Arranged the mobile reference topbar into a clear two-row grid: brand/profile above, countdown below.
- Added compact, readable countdown sizing for phone widths.
- Made the collapsed mobile workspace navigation heading and toggle visible.
- Prevented dashboard KPI values from wrapping awkwardly on narrow screens.

## Design
- Uses the approved `upsc_prelims_preparation_studio.css` navy, blue and light-blue palette.
- Retains existing dashboard structure, feature logic, countdown IDs and Mini App behavior.

## Validation
- `npm run build` passed, including approved design, inline script, MRI, CSAT, calendar, readiness and Gemini MCQ regression tests.
- Static validation only; no live Netlify, Apps Script, Google Sheets, Telegram or device-browser test was performed.
