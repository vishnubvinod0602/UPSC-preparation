import fs from 'node:fs';
import assert from 'node:assert/strict';
const gsScheduler=fs.readFileSync('netlify/functions/gemini-daily-mcq-scheduler.mjs','utf8');
const csatScheduler=fs.readFileSync('netlify/functions/gemini-daily-csat-scheduler.mjs','utf8');
const backend=fs.readFileSync('backend/apps-script/Google_Apps_Script_Backend.gs','utf8');
for (const [name,source] of [['GS',gsScheduler],['CSAT',csatScheduler]]) {
  assert.match(source,/const FALLBACK_SUBJECT = "Current Affairs"/);
  assert.match(source,/const FALLBACK_FOCUS = "UPSC-relevant Current Affairs developments/);
  assert.match(source,/date, revisionDate: date, day: hasPlannerDay \? rawDay : 0/);
}
assert.match(backend,/day===0&&\/\^current affairs\$\/i\.test\(subject\)&&!!focus/);
assert.match(backend,/difficulty-bank-v6/);
assert.match(backend,/csat-shared-bank-v5-single-generation/);
assert.match(backend,/questions\.length!==40/);
assert.match(backend,/duplicate daily MCQ rejected/i);
assert.match(backend,/CSAT bank rejected:.*duplicate previously published/i);
console.log('v269 GS/CSAT context-normalization regression checks passed.');

// v269 context normalization: direct/wrapped argument forms and explicit diagnostics.
assert.match(backend,/function geminiMcqContextFromArgs_\(args\)/);
assert.match(backend,/value\.context&&typeof value\.context==="object"/);
assert.match(backend,/value\.mcqContext&&typeof value\.mcqContext==="object"/);
assert.match(backend,/difficulty-bank-v6/);
assert.match(backend,/invalid fields: "\+failures\.join/);
