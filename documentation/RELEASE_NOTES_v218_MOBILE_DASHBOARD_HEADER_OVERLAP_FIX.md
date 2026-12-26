# v218 — Mobile dashboard header and overlay fix

- Rebuilt the authenticated mobile top bar as a two-column/two-row layout: brand and student profile on row one, countdown on row two.
- Removed absolute positioning from the countdown at mobile widths so it cannot overlap the brand/profile.
- Improved welcome heading sizing and wrapping, while keeping the sprout inline.
- Kept KPI cards in a readable two-column mobile grid.
- Moved the install affordance to the opposite lower corner and added bottom breathing room.
- Hid the injected Netlify badge on authenticated dashboard pages so it cannot obscure content.
- Updated service-worker shell cache to v218.
