# Release v1.0.366 — Live Diagnostics Monitor

## Added
- Admin System Diagnostics now includes a live service monitor.
- The monitor checks the Netlify API health endpoint immediately and every 60 seconds while the site is open.
- It refreshes when the browser returns online or the page becomes visible again.
- It displays API reachability and latency, Apps Script reachability/authentication state, configured Gemini account count, deployed release and last-check timestamp.
- The monitor uses the existing health endpoint only. It does not generate Gemini content, consume Gemini generation quota, read student records, or modify stored data.
- The existing comprehensive diagnostic run remains available as a separate administrator-triggered action; its Gemini probe may consume a small amount of quota.

## Validation
- `npm run build` passed, including static implementation validation and the complete registered regression suite.
- Live external service status still depends on the deployed Netlify environment and its connected Apps Script configuration.
