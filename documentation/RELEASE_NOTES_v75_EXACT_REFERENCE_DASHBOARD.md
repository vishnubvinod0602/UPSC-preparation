# v75 — Reference dashboard reconstruction

- Replaced the prior hero/countdown dashboard composition with the supplied reference structure: dark teal top header, dark left navigation, welcome/date row, five KPI cards, preparation overview, performance trend, key insights, subject accuracy, and latest MRI summary.
- Preserved existing navigation destinations, modules, dashboard renderer compatibility IDs, profile photo settings and Apps Script integration.
- KPI and trend values are computed from saved MRI records; study time and syllabus coverage are computed from saved study/tracker records. Subject accuracy is shown only when saved MRI records contain subject-level results; the UI does not fabricate sample percentages.
- Kept existing GS and CSAT mock schedules accessible in the lower dashboard section and through the sidebar.
- Used the requested warm sand, deep plum, soft lavender, coral, saffron and olive palette.
- npm run build and static project validation passed. No live browser, Telegram, Apps Script, or real account verification was performed.
