# Full audit — v321 repository structure and production-readiness pass

## Source inspected
`UPSC_Study_Website_v320_Clean_Dashboard.zip` (462 archive entries; ZIP integrity passed before extraction).

## Findings corrected
1. **Environment-template drift:** `.env.example` described a six-account Gemini pool while the build-validated `ENV.example` only documented two keys and omitted additional-account labels. The templates are now identical and document the same ordered multi-account configuration.
2. **Unstructured release history:** 55 release/audit documents were at repository root. They are now grouped under `documentation/releases/`.
3. **Missing top-level orientation:** Added `README.md` with the project map, deployment paths, validation command and production smoke-test boundary.
4. **Release identity:** Updated package version and service-worker cache namespace to v321 and added a regression test to prevent version/template/path drift.

## Verification
- Full `npm run build` regression suite: passed after the v321 changes.
- Static JS and Apps Script syntax checks: passed.
- Netlify publish/functions path contracts: passed.
- ZIP integrity: verified after packaging.

## Known production limitations
- **Dependency lockfile:** No `package-lock.json` was present. A lockfile generation attempt could not complete because the package registry was unavailable from the build environment. Direct dependency versions remain pinned in `package.json`, but transitive dependency resolution is not reproducible until a lockfile is generated in a network-enabled environment and committed.
- **Live integrations:** No live Netlify, Apps Script, Google Sheets/Calendar, Telegram or Gemini requests were made. Credentials, scopes, deployed Apps Script version, scheduled worker execution, quota behaviour and real student isolation require post-deployment smoke tests.
- **Content Security Policy:** The current compatibility policy still permits inline scripts/styles. Tightening it requires a separate nonce/hash migration and full browser validation; it is not silently changed in this structural release.

## Release decision
Source-level checks pass. Treat v321 as deployment-ready **subject to** the dependency-lockfile action and live integration smoke tests above; do not interpret static tests as proof that third-party services are operational.
