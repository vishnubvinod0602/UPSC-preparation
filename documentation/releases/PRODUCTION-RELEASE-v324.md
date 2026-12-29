# Production release v324 — System Diagnostics runtime fixes

## Fixes

- Added a local `escapeHtml` helper used by the System Diagnostics renderer so diagnostic categories, names and provider details can be safely rendered without a `ReferenceError`.
- Changed `diagnoseGeminiAccounts` to return `ok: true` when the admin-only diagnostic operation completes, independently of whether any Gemini credential passes its live probe.
- Added `diagnosticPassed` to report aggregate credential health separately from endpoint execution success.
- Kept every per-account result in the response, including invalid-key, permission, quota, timeout and network errors, so the admin panel can show actionable detail when all accounts fail.
- Updated the browser diagnostic summary so zero configured keys and all-failed configured keys appear as diagnostic failures instead of throwing a generic API transport error.
- Updated the service-worker cache to v324.

## Verification

- `npm run build` passed, including the complete existing regression suite and the new `test-v324-system-diagnostics-runtime-fixes.mjs` test.
- Static validator checked 472 project files.
- ZIP archive integrity verified after packaging.

## Live-service caveat

The build suite does not make live Gemini or Apps Script requests. After deployment, run Admin → System Diagnostics. The panel will now expose per-account Gemini provider results. A credential can still fail at runtime because of its key, account permissions, quota, network access, or configured model; those results must be reviewed in the deployed diagnostic report.
