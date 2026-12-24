# v146 — Profile dropdown arrow and keyboard navigation fix

## Fixes
- Anchored the top-right profile dropdown to its profile control so opening it does not behave like a normal flex item or shift the header.
- Added explicit hidden-state styling, visible menu styling, stacking order, mobile placement, hover and keyboard focus states.
- The down-chevron button opens the menu; ArrowDown opens it and focuses the first action.
- ArrowUp/ArrowDown move between menu actions; Escape closes and restores focus; outside pointer/focus closes the menu.
- Chevron rotates while the menu is expanded.

## Validation
- `npm run build` passed, including JS/Apps Script syntax, MRI, CSAT, calendar, readiness, Gemini and shared question-bank regression checks.
- This is static validation. Live browser/device, Netlify, Apps Script and Telegram tests were not performed.

## Shared question-bank fairness
- Student batch selection now prefers questions with the fewest prior claims across all students for that plan-day pool, while still excluding questions already claimed by the current student. This reduces overlap and gives students distinct sets while unclaimed questions remain.
- The pool is still filled incrementally in 10-question generation calls as students request batches; it is not a 40-question pre-generation job.
