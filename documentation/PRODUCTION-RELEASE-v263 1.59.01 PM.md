# UPSC Study Website — v263 deployment hardening

## Changes
- Moved daily GS and CSAT scheduled generation out of the 30-second scheduled-function execution window. The cron functions now dispatch to authenticated Netlify Background Functions; the existing validated generation workflows execute in the background (up to Netlify's 15-minute background execution limit).
- Background worker endpoints require the existing server-side `NETLIFY_API_SECRET` in `x-upsc-worker-secret`; comparisons use Node's timing-safe byte comparison.
- Scheduled dispatch uses Netlify's `URL` environment variable, with `DEPLOY_PRIME_URL` and optional `NETLIFY_SITE_URL` fallbacks.
- Netlify build explicitly runs `npm run build`, including the full regression suite.
- Service-worker cache advanced to v263 and now precaches the v259 readability and v260 login-contrast stylesheets using the same versioned URLs as the HTML.
- Updated cache-version assertions and added deployment-hardening regression tests.
- Direct dependency versions are pinned to exact versions.

## Deployment requirements
1. Deploy the complete project root so `netlify.toml`, `package.json`, `public/`, `netlify/functions/`, `backend/`, and `scripts/` remain at their expected relative paths.
2. Confirm Netlify's `URL` environment variable is present (Netlify supplies it for deployed sites). If absent, set `NETLIFY_SITE_URL` to the canonical HTTPS site URL.
3. Keep `NETLIFY_API_SECRET` identical to the existing Apps Script shared secret. Do not expose it in public files.
4. Confirm the two `*-worker-background` functions appear in the deployed Functions list and that background functions are enabled for the site's plan.
5. After deployment, use Netlify Functions → Run now for the scheduled dispatchers and inspect the corresponding background-worker logs.
6. Deploy the Apps Script source as a new Web App version only if the deployed Apps Script is not already at the matching source revision. Preserve its existing deployment URL and access policy.

## Validation
- `npm run build` passed locally, including the static project validator and the full existing regression suite plus v263 deployment-hardening checks.
- All JavaScript and Apps Script syntax checks passed.
- No live Netlify, Gemini, Telegram, Google Apps Script, Drive, Calendar, or spreadsheet calls were made. Production runtime is therefore not certified by local tests.

## Dependency lockfile limitation
The build environment could not reach `registry.npmjs.org` (DNS `EAI_AGAIN`), so a complete npm lockfile could not be generated or verified here. Direct dependency versions are pinned exactly; generate and commit `package-lock.json` in a network-enabled environment before enabling strict `npm ci` installs.
