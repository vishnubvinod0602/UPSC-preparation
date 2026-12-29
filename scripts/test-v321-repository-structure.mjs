import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const sw = fs.readFileSync('public/sw.js', 'utf8');
const env = fs.readFileSync('ENV.example', 'utf8');
const dotEnv = fs.existsSync('.env.example') ? fs.readFileSync('.env.example', 'utf8') : null;
const netlify = fs.readFileSync('netlify.toml', 'utf8');

assert.equal(pkg.version, '1.0.327', 'package version must match this release');
assert.match(sw, /upsc-studio-shell-v327/, 'service worker cache must be versioned for this release');
if (dotEnv !== null) assert.equal(dotEnv, env, '.env.example and ENV.example must not drift when the optional local copy exists');
assert.match(env, /^GEMINI_API_KEY=/m);
assert.match(env, /^GEMINI_API_KEY_BACKUP=/m);
assert.match(env, /^GEMINI_API_KEYS=/m);
assert.match(netlify, /publish = "public"/);
assert.match(netlify, /functions = "netlify\/functions"/);
for (const required of ['public/index.html', 'netlify/functions/api.mjs', 'backend/apps-script/Google_Apps_Script_Backend.gs', 'scripts/validate-build.mjs', 'documentation/releases/PRODUCTION-RELEASE-v321.md', 'documentation/releases/FULL-AUDIT-v321.md']) {
  assert.ok(fs.existsSync(required), `required project file missing: ${required}`);
}
for (const entry of fs.readdirSync('.')) {
  assert.ok(!/^(PRODUCTION-RELEASE|FULL-AUDIT)-v\d+\.md$/.test(entry), `historical release document left in project root: ${entry}`);
}
assert.ok(fs.statSync('public/index.html').size > 100_000, 'main application shell unexpectedly small');
console.log('Repository structure, Netlify paths, version/cache, and canonical environment-template checks passed.');
