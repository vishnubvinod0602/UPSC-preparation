# UPSC Study Website

Production-oriented UPSC preparation platform with a student dashboard, admin command centre, Gemini-powered question generation, Telegram integration, and Google Apps Script/Sheets persistence.

## Repository layout

```text
.
├── public/                  # Netlify-published website, PWA assets and static templates
│   ├── index.html           # Main application shell
│   ├── telegram-mini-app.html
│   ├── sw.js                # Service worker; cache version must change with releases
│   ├── dashdark/            # Dashboard styles and presentation assets
│   ├── icons/               # PWA and UI icons
│   ├── templates/            # Import/export templates and examples
│   └── vendor/              # Pinned local vendor assets
├── netlify/functions/       # Server-side API, authentication and scheduled workers
├── backend/apps-script/     # Google Apps Script backend and manifest
├── scripts/                 # Static validation and regression tests
├── documentation/           # Setup, architecture, operations and historical notes
│   ├── releases/            # Versioned release notes and audit reports
│   └── design-reference/    # Approved visual references
├── netlify.toml             # Netlify build, routing, headers and schedules
├── package.json             # Build/test commands and pinned direct dependencies
├── ENV.example              # Canonical deployment environment template
└── .env.example             # Optional local copy; ENV.example is canonical
```

## Local validation

- Node.js 22 or newer is recommended.
- Install dependencies with `npm install` (the project does not commit a generated lockfile in this release; see the release audit for the dependency-lock limitation).
- Run `npm run build` to execute static validation and the complete regression suite.

## Deployment

1. Deploy the **repository root** to Netlify, not only `public/`.
2. Keep `netlify.toml`, `.nvmrc`, `package.json`, `ENV.example`, `public/`, and `netlify/functions/` together. Netlify is pinned to Node 22; local development should use the same major version.
3. Configure every required environment variable in Netlify from `ENV.example` before the first deploy. Never commit real API keys, Telegram tokens, secrets, or Apps Script credentials.
4. Set `TELEGRAM_REDIRECT_URI` and `WEBAUTHN_ORIGIN` to the final HTTPS site URL, and set `WEBAUTHN_RP_ID` to its hostname without `https://`.
5. Deploy `backend/apps-script/` to the existing Google Apps Script project while preserving its existing Script Properties, spreadsheet, encryption salt and deployment identity. Confirm the Web App is deployed for the intended access policy and update `APPS_SCRIPT_URL` if the deployment URL changed.
6. After deployment, run Admin → System Diagnostics and verify Gemini account rotation, Apps Script, Sheets, Calendar and Telegram against the live deployment. Test login, a student CSAT retrieval, an admin JSON import, and scheduled function invocation.

## Important production boundary

The automated build validates source syntax, configuration contracts, asset references and regression behaviour. A successful local build cannot guarantee a failure-free deployment: Netlify environment variables, dependency registry availability, external credentials, Google Apps Script permissions, Telegram settings, scheduled invocations and student data isolation require live verification. Complete the live smoke-test checklist in `documentation/README_CONSOLIDATED_DEPLOYMENT.md` after deployment.

## Gemini SDK and smart context cache (v329)

- Gemini generation for the daily GS MCQ bank and CSAT bank now uses Google's official `@google/genai` JavaScript SDK (`2.30.0`).
- Netlify installs this dependency from `package.json` during deployment. For local development run `npm install` before `npm run dev`.
- Stable UPSC policy instructions are separated from the changing daily planner prompt. Gemini 3.x models attempt an account-isolated explicit cache only when the stable context reaches 4,096 tokens; cache resources expire after one hour and are reused by warm function instances.
- Gemini 4 models use a stable leading system-instruction prefix to make implicit caching possible. Implicit cache hits are provider-managed and are not guaranteed.
- If cache creation is unsupported, too small, unavailable, or expires, generation continues without explicit caching. API keys and cached prompt text are never written to logs.
- SDK/cache counters are exposed by `getGeminiSdkDiagnostics()` for server-side diagnostics. Cache savings are measured only from provider `cachedContentTokenCount` usage metadata; no estimated savings are presented as actual savings.
- The current container could not reach `registry.npmjs.org` (DNS `EAI_AGAIN`), so dependency installation and live Gemini calls could not be verified here. Verify the first Netlify deploy and run Admin → System Diagnostics after setting the Gemini keys.

## v330 production hardening
- Added a bounded REST compatibility fallback used only when the declared `@google/genai` package is absent at runtime. Normal deployments with the dependency installed continue to use the official Google GenAI SDK.
- The fallback intentionally bypasses explicit context-cache resources, so a temporary dependency installation problem cannot take down MCQ/CSAT generation. Cache use remains available on the SDK path.
- Corrected CSAT 429 retry metadata to the five-minute retry interval expected by the scheduler regression test (120 seconds in the current policy test).
- Full project regression build passed in the local environment. Live Gemini credentials, remote cache creation and external integrations were not exercised.

## v1.0.334 — Passkey list reliability

- Added a short-lived, per-student Google Apps Script CacheService cache for passkey device-list reads. Cache entries expire after 20 seconds and are invalidated after registration and revocation.
- Reduced passkey-list spreadsheet reads to the eight columns required by the credential record.
- Coalesced duplicate browser passkey-list refreshes and added a short client-side display cache to avoid repeated Apps Script calls during login/settings navigation.
- Apps Script upstream timeout failures now return HTTP 503 with `Retry-After: 5` and `retryable: true`, instead of being misclassified as HTTP 400.
- Added `test-v333-passkey-list-resilience.mjs` to the production build.

**Apps Script deployment note:** Because the cache and sheet-read optimization are in `backend/apps-script/Google_Apps_Script_Backend.gs`, copy the updated backend into the Apps Script project and deploy a new Web App version. Deploying only the Netlify ZIP will not update the Apps Script backend.

## v1.0.351 — Daily GS QBank and issue-logging preservation

The manual Daily GS Excel publisher intentionally uses the existing `GEMINI_MCQ_POOL` storage, `saveGeminiMcqPool_` validation/write path and `activateGeminiMcqPool_` registry activation. Student retrieval continues through `readDailyMcqBatch_`, the date/day registry resolver and existing claim sheet, delivering the established 10-question sets from the same 40-question bank. The Netlify API catch path and Apps Script central `SYSTEM_ISSUE_LOG` remain in place. A regression test guards these integration contracts.


# v1.0.354 — Complete integrated source bundle

This bundle consolidates the latest available project source through v352 and retains the accumulated website modules, Netlify functions, backend/Apps Script source, templates, documentation, and regression tests. The v1.0.354 package version is a release-bundle identifier; it does not represent a new feature implementation beyond the included source.

## Included feature areas

- UPSC Prelims study dashboard, student/admin workflows, authentication and passkey resilience.
- GS and CSAT practice flows, shared question-bank handling, daily question generation and publishing.
- Daily GS Excel import/publishing through the existing shared QBank path; 40-question pool and four 10-question student batches.
- Daily CSAT JSON import and 16-question rendering, including multiple reading-comprehension passages.
- Gemini API-key rotation/fallback, usage tracking, scheduling, deadlines and generation reliability safeguards.
- PYQ/question-bank imports, mock tests, current-affairs and study-planning workflows.
- Prelims readiness calculations, checklist/timetable tools, diagnostics and reporting.
- Central issue logging, private Error Lab record workflows, retry/edit/read paths and preservation safeguards.

## Validation status

The static validator and deployment preflight passed. Regression tests through v328 passed before the aggregate command exceeded the execution time limit; the remaining v329–v352 regression tests were run individually and passed. ZIP integrity is checked after packaging.

A clean dependency installation with a generated `package-lock.json`, a complete uninterrupted `npm run build`, and live Netlify/Apps Script staging tests have not been verified in this environment. Do not treat this bundle as deployment-certified until those checks pass on Node 22 in a network-enabled environment. No production data reset or encryption-salt replacement is included.


# Production validation report — v1.0.355

Validation date: 2026-12-30
Runtime used: Node.js v22.16.0, npm 10.9.2

## Passed locally

- `node scripts/validate-build.mjs` — passed; checked 516 project files, JavaScript/Apps Script syntax, environment template and frontend API mappings.
- `node scripts/test-v346-deployment-preflight.mjs` — passed; Node 22 pin, Netlify paths, environment template and critical function entrypoints.
- `npm run build` — completed with exit code 0. The full chained regression suite passed, including all legacy checks and v329–v352 tests.
- ZIP integrity check — passed after packaging.

## Not yet production-certified

- `npm install --package-lock-only --ignore-scripts --no-audit --no-fund` did not complete within the available 300-second window. No `package-lock.json` was produced.
- No `node_modules` directory was present; therefore this run validates the repository's static/regression suite but does not prove a clean third-party dependency install or Netlify's dependency-backed build.
- No live Netlify deploy, Apps Script deployment, Google Sheets authorization, Gemini API call, Telegram delivery, passkey/browser authentication, or two-student end-to-end staging test was performed.
- The environment did not provide the project's production secrets or access to the user's live services. Do not put secrets into this source bundle.

## Required release gate

In a network-enabled Node 22 environment, from this directory:

```bash
npm install --package-lock-only --ignore-scripts --no-audit --no-fund
npm ci
npm run build
```

Commit and deploy the generated `package-lock.json` with the source. Then deploy to a separate staging site and Apps Script version, configure all required environment variables from `ENV.example`, and run the live integration checks before promoting to production. Preserve the existing production spreadsheet and encryption configuration; do not reset data or rotate encryption salts during deployment.

## Scope

This is the consolidated source bundle through v352, with the full local regression suite passing. The v1.0.355 number identifies this validation package; it does not claim new application feature code or live deployment certification.


# v1.0.356 — Manual GS registry verification fix

## Reported failure
`importManualGeminiGsBank` failed during activation with `MCQ registry upsert verification failed`.

## Root cause addressed
The registry stores planner dates in a Google Sheets date column. `getValues()` can return a JavaScript `Date` object for that cell, while the upsert verification compared `String(cell)` with an ISO date such as `YYYY-MM-DD`. A valid row could therefore fail verification after the write.

## Change
- Added `geminiMcqRegistryDateKey_()` to normalize date cells from `Date` values, ISO date strings, and ISO date-time strings to `YYYY-MM-DD`.
- Applied normalization consistently to registry archive matching, upsert deduplication, post-write verification, and active pool lookup.
- Kept the registry key, question bank, student claim sheets, and prior banks intact. No cleanup/reset or claim deletion was added.
- Added `test-v356-mcq-registry-date-normalization.mjs` to the build chain.

## Tests run
- `node scripts/validate-build.mjs` — passed (518 project files).
- `node scripts/test-v346-deployment-preflight.mjs` — passed.
- `node scripts/test-v356-mcq-registry-date-normalization.mjs` — passed.
- `node scripts/test-v351-gs-qbank-and-issue-logging-preservation.mjs` — passed.
- `node scripts/test-v352-error-lab-preservation.mjs` — passed.
- ZIP integrity — passed.

## Deployment required
This fix is in `backend/apps-script/Google_Apps_Script_Backend.gs`. It will not affect the live site until the updated Apps Script backend is deployed as a new version. Deploy the backend first, then retry the same manual GS Excel import. Do not delete the registry sheet, question bank, claims, or change encryption settings.

A full production release gate still requires a clean `npm ci`, full build in the deployment environment, and live staging tests. These were not performed as part of this targeted fix.


# v1.0.357 — Daily GS student set distribution fix

## Reported issue
Student retrieval failed with: `The selected student set failed the exact five-category distribution check. No claim was saved.`

## Root cause addressed
The student-set selector correctly selects two questions from each of the five `upscCategory` values. However, its final difficulty-count assertion was calculated from the separate `difficulty` field. Imported/model workbooks may use different difficulty labels, so a valid five-category set could fail the unrelated difficulty assertion.

## Change
- Derive the three aggregate difficulty buckets from the canonical five-category field:
  - `EASY` -> `Easy`
  - `HARD` -> `Hard`
  - `UPSC PYQ EASY`, `UPSC PYQ HARD`, `UPSC 2027 EXPECTED LEVEL` -> `UPSC-level`
- Apply the same normalization to newly selected sets and idempotent retry validation.
- Preserve the exact five-category requirement: two questions per category.
- Claims are still written only after all validation passes. Existing claims and bank rows are not reset or rewritten.
- The v356 registry date-normalization fix is retained.

## Tests run
- Static validation — passed (520 project files).
- Deployment preflight — passed.
- v356 registry date normalization regression — passed.
- v357 category-derived student set regression — passed.
- v351 QBank/activation/student-claim/central-logging preservation — passed.
- v352 Error Lab preservation — passed.
- ZIP integrity — passed.

## Deployment
Deploy the updated `backend/apps-script/Google_Apps_Script_Backend.gs` as a new Apps Script Web App version. Ensure the website's Apps Script endpoint points to that new deployment. Then retry student retrieval. No question-bank or student-claim deletion is required.

Live Apps Script verification is still required. Do not reset production data or change encryption configuration.


# v1.0.358 — Daily GS category normalization and diagnostic fix

## Reported failure
Student retrieval continued to fail at the final five-category distribution assertion after v357.

## Changes
- Added canonical category normalization (Unicode NFKC, trim, uppercase, collapse internal whitespace).
- Applied it consistently to bank completeness statistics, student-set candidate selection, new-set distribution checks, and idempotent claim validation.
- Preserved the canonical five-category allocation: exactly two questions from each category.
- Replaced the opaque distribution error with aggregate category counts, so a future failure identifies the observed mix without exposing question text or student data.
- Preserved the v356 registry date normalization and v357 category-derived mix fix.
- Added the v358 regression test to the build chain.

## Tests run
- Static validator — passed (522 project files).
- Deployment preflight — passed.
- v356 registry date normalization — passed.
- v357 category-derived difficulty mix — passed.
- v358 category normalization — passed.
- v351 QBank and claim preservation — passed.
- v352 Error Lab preservation — passed.
- ZIP integrity — passed.

## Deployment note
The change is in the Apps Script backend. Deploy the v358 backend source as a new Apps Script Web App version and ensure the website is configured to call that exact deployment. The prior v357 source may still emit the same generic error because its check did not normalize category strings. Live student retrieval has not been verified from this environment.

Do not delete the bank, registry or claims sheets. The enhanced error will include only aggregate category counts if the problem persists.

## v364 regression reconciliation
- Updated the historical v284 daily-question contract test to require the current 10 GS + 5 Current Affairs planner-day composition and visible CA numbering 11–15.
- Updated v349/v351/v352 manual-import preservation tests to validate the v363 same-date replacement implementation, backup/rollback, read-back verification, shared GS pool and Error Lab isolation.
- Added `scripts/test-v364-regression-contracts.mjs` for combined daily composition, rendering, replacement, rollback and activation contracts.
- No spreadsheet reset, encryption salt change, or deletion of existing claim records is part of this release.
