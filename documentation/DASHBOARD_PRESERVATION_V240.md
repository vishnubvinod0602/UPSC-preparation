# v240 — Original dashboard preservation

- Restores the original v238/v239 student workspace grid and permanent navigation sidebar on the main Dashboard.
- Removes the v239 feature-launcher injection from the top of the dashboard. Existing dashboard analytics and widgets remain in their original markup and order.
- When a student opens a feature, the sidebar is hidden and the selected feature occupies the workspace; a Back to website dashboard control returns to the original dashboard.
- Admin Command Centre retains its dashboard-first, one-feature-at-a-time view behavior.
- Service-worker cache is bumped to v240 so browsers fetch the updated shell.

## Validation
`npm run build` passed locally, including static validation and the full regression suite. The validator reports that it makes no live service requests. Netlify deployment, live Apps Script connectivity, authentication, and real-browser/device behavior still require deployment smoke testing.
