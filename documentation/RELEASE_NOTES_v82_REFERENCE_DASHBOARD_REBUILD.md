# UPSC Prelims Preparation Studio v82 — Reference Dashboard Rebuild

## Scope
This release applies the user's 16-point dashboard specification to the existing v81 project. It is a presentation and dashboard-rendering update; it does not change Apps Script schemas, encrypted storage, authentication, Netlify functions, environment variables, or Telegram Mini App code.

## UI changes
- Suppresses the legacy `.app-header` after authentication so only the unified reference header is visible.
- Uses one 88 px dark-teal header with Ashoka emblem, Parliament artwork, Plan/Learn/Practise/Analyse/Improve navigation, notifications, authenticated name/photo and an accessible profile dropdown.
- Repositions Dashboard under the Workspace heading and retains all existing navigation routes and additional feature links.
- Sets a responsive 250–286 px independently scrollable deep-teal sidebar with compact 39 px navigation rows and a turquoise active state.
- Rebuilds the welcome strip, five labelled KPI cards, preparation overview, progress bars, and three-column insight/subject/MRI row around the reference proportions.
- Keeps the lower roadmap, upcoming tests and feature hub so the reference dashboard does not remove any existing application tools.
- Adds responsive tablet/mobile breakpoints and preserves the separate Telegram Mini App.

## Dashboard data changes
- Uses authenticated student's own valid MRI records for overall, GS/ART and CSAT weighted accuracy.
- Computes recent improvement only when comparable same-paper tests exist, or from adjacent three-test windows when six valid records are available.
- Computes planned test completion from the configured GS and CSAT mock schedules and the authenticated student's valid mock records.
- Computes weekly study hours from that student's dated progress logs.
- Computes syllabus coverage against the full subject/topic list, not only already-recorded tracker rows.
- Renders a responsive dual-series GS/ART (blue) and CSAT (purple) trend using actual MRI test dates; missing series remain missing rather than being fabricated.
- Builds insights from actual RCA counts, MRI time diagnostics and valid test scores.
- Selects the latest valid MRI for the authenticated student and shows the actual test name, paper, attempts, score, accuracy, latest-record RCA and action plan.
- Builds subject accuracy from valid subject-level MRI breakdowns when present and from daily study logs containing valid subject/attempted/correct counts. Empty states explain when records are insufficient.

## Static validation
- `npm run build` passed.
- JavaScript and Apps Script syntax validation passed.
- Frontend API mapping validation passed.
- Calendar sync lock protocol checks passed.
- CSS parser reported zero top-level parse errors.
- HTML contains 391 unique IDs and no duplicates.
- Apps Script backend, Netlify functions, `netlify.toml`, and `public/telegram-mini-app.html` are byte-for-byte unchanged from v81.

## Verification limits
No live sign-in, two-student isolation test, Google Apps Script request, Telegram session, or production browser screenshot comparison was performed. The target screenshot dimensions and layout proportions are reflected in the CSS, but a 99% pixel-match certification requires a fresh authenticated browser screenshot at 1536 × 864 and comparison against the supplied reference.
