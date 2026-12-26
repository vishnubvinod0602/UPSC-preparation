import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const read = (path) => readFile(new URL(path, root), 'utf8');
const toml = await read('netlify.toml');
const sw = await read('public/sw.js');
const gsSchedule = await read('netlify/functions/gemini-daily-mcq-scheduler.mjs');
const csatSchedule = await read('netlify/functions/gemini-daily-csat-scheduler.mjs');
const gsWorker = await read('netlify/functions/gemini-daily-mcq-worker-background.mjs');
const csatWorker = await read('netlify/functions/gemini-daily-csat-worker-background.mjs');

assert.match(toml, /command\s*=\s*"npm run build"/, 'Netlify must run the complete project validation/build suite.');
assert.match(toml, /\[functions\."gemini-daily-mcq-scheduler"\][\s\S]*?schedule\s*=\s*"\*\/5 \* \* \* \*"/);
assert.match(toml, /\[functions\."gemini-daily-csat-scheduler"\][\s\S]*?schedule\s*=\s*"\*\/5 \* \* \* \*"/);
assert.match(gsSchedule, /gemini-daily-mcq-worker-background/);
assert.match(csatSchedule, /gemini-daily-csat-worker-background/);
assert.match(gsWorker, /x-upsc-worker-secret/);
assert.match(csatWorker, /x-upsc-worker-secret/);
assert.match(gsWorker, /runGeminiDailyMcqScheduler/);
assert.match(csatWorker, /runGeminiDailyCsatScheduler/);
assert.match(sw, /upsc-studio-shell-v263/);
assert.match(sw, /upsc-v259-readable-text\.css\?v=259/);
assert.match(sw, /upsc-v260-login-contrast\.css\?v=260/);

for (const path of [
  'netlify/functions/gemini-daily-mcq-scheduler.mjs',
  'netlify/functions/gemini-daily-csat-scheduler.mjs',
  'netlify/functions/gemini-daily-mcq-worker-background.mjs',
  'netlify/functions/gemini-daily-csat-worker-background.mjs'
]) {
  const { status } = await import('node:child_process').then(({ spawnSync }) => {
    const result = spawnSync(process.execPath, ['--check', new URL(path, root).pathname], { encoding: 'utf8' });
    if (result.status !== 0) throw new Error(`${path}: ${result.stderr || result.stdout}`);
    return result;
  });
  assert.equal(status, 0);
}
console.log('v263 deployment hardening checks passed.');
