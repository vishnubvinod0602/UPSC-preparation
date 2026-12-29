# UPSC Study Website v266 — Netlify missing environment-template fix

## Root cause
Netlify's build log showed ENOENT for `/opt/build/repo/.env.example` in `scripts/validate-build.mjs`. This was a missing repository file at build time, not a Node.js runtime issue.

## Fix
- Added `ENV.example` as the canonical, Git-friendly environment template (non-dot filename).
- Updated the build validator to read `ENV.example`, not `.env.example`.
- Kept `.env.example` for local developer convenience.
- Retained the v265 Node.js 22.16.0 pin and the v264 Gemini primary/backup key rotation.

This means the Netlify build no longer depends on a dotfile being included by the Git checkout.

## Deployment
Commit/push the complete v266 project root. Confirm `ENV.example` is visible in the Git repository at the same level as `package.json` and `netlify.toml`. Do not add actual secrets to either template. Real keys remain Netlify environment variables.

## Validation
Full `npm run build` passed. A second build was run after temporarily removing `.env.example`; it also passed, proving the reported missing-dotfile failure is fixed.
