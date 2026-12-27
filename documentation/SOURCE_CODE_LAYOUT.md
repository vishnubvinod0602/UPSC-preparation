# Source code layout

The production application remains a compatibility-first web app. Its established `public/index.html` contains the legacy application shell and inline runtime used by existing navigation and feature integrations; it is intentionally not split wholesale in this release because doing so without full browser regression coverage could break authentication, dashboards or student records.

New isolated features should be placed under:
- `public/assets/js/` for feature JavaScript modules.
- `public/assets/css/` for feature-specific styles.
- `scripts/` for automated build and regression tests.
- `backend/apps-script/` for server-side Apps Script.
- `documentation/` for architecture, deployment and release notes.

The study-plan PDF export is the first feature moved into this modular asset structure.
