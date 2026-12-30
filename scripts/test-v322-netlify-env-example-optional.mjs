import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const validator = fs.readFileSync('scripts/validate-build.mjs', 'utf8');
assert.match(validator, /try\s*\{\s*localEnvExample\s*=\s*await readFile\(join\(root, "\.env\.example"\), "utf8"\);\s*\}/);
assert.match(validator, /error\?\.code !== "ENOENT"/);
assert.match(validator, /localEnvExample !== null && localEnvExample !== envExample/);
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
assert.match(pkg.version,/^1\.0\.\d+$/);
assert.match(fs.readFileSync('public/sw.js', 'utf8'), /upsc-studio-shell-v328/);
console.log('v322 Netlify build no longer requires the optional root .env.example; ENV.example remains canonical.');
