# v151 — Admin Command Centre structural fix

## Root cause
A premature closing `</div>` immediately after the Daily Topic MCQ pane closed `#workspace`. All subsequent workspace panes—including Subject Tracker, MRI, Admin Command Centre and other dashboard sections—were parsed as siblings outside the workspace.

The tab switcher only hides/shows direct `#workspace > .tabpane` children, and the workspace grid/layout CSS also applies only to those children. As a result, selecting Admin Command Centre could leave the dashboard visible while the admin content did not render in the workspace.

## Fix
- Removed the premature closing wrapper after `#tab-mcq`.
- Restored all 23 workspace panes as direct children of `#workspace`.
- Added a structural regression assertion to the build checks.
- Bumped the service-worker cache to v151.

## Validation
- HTML structure parser confirmed all 23 `.tabpane` sections are direct children of `#workspace`.
- Full `npm run build` passed, including six inline script syntax checks and all existing regression suites.
- No live browser or production deployment test was performed.
