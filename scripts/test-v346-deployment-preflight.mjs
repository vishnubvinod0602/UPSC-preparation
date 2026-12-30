import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const read = (path) => readFile(new URL(path, root), 'utf8');
const pkg = JSON.parse(await read('package.json'));
const nvmrc = (await read('.nvmrc')).trim();
const netlify = await read('netlify.toml');
const env = await read('ENV.example');

assert.equal(pkg.version, '1.0.346');
assert.equal(pkg.engines?.node, '22.x', 'Node major must be pinned in package.json.');
assert.equal(nvmrc, '22', '.nvmrc must match the Netlify Node major.');
assert.match(netlify, /\[build\.environment\][\s\S]*?NODE_VERSION\s*=\s*"22"/);
assert.match(netlify, /command\s*=\s*"npm run build"/);
assert.match(netlify, /publish\s*=\s*"public"/);
assert.match(netlify, /functions\s*=\s*"netlify\/functions"/);
for (const name of ['APPS_SCRIPT_URL', 'NETLIFY_API_SECRET', 'SESSION_SECRET', 'TELEGRAM_LOGIN_BOT_TOKEN', 'TELEGRAM_OIDC_CLIENT_SECRET', 'WEBAUTHN_ORIGIN', 'WEBAUTHN_RP_ID', 'GEMINI_API_KEY']) {
  assert.match(env, new RegExp(`^${name}=`, 'm'), `ENV.example missing ${name}`);
}
for (const file of ['netlify/functions/api.mjs', 'netlify/functions/auth-start.mjs', 'netlify/functions/auth-callback.mjs', 'netlify/functions/gemini-daily-csat-scheduler.mjs', 'netlify/functions/gemini-daily-mcq-scheduler.mjs']) {
  await read(file);
}
console.log('v346 deployment preflight passed: Node 22 pin, Netlify paths, required environment template and critical function entrypoints.');
