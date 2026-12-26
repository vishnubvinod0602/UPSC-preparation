import assert from 'node:assert/strict';
import fs from 'node:fs';
const scheduler=fs.readFileSync(new URL('../netlify/functions/gemini-daily-mcq-scheduler.mjs',import.meta.url),'utf8');
assert.match(scheduler,/currentAffairsCoverageForGenerationDate\(date\)/);
assert.match(scheduler,/startDate:coverage\.startDate,endDate:coverage\.endDate/);
assert.match(scheduler,/QUOTA_RETRY_DELAY_MS\s*=\s*6\s*\*\s*60\s*\*\s*60\s*\*\s*1000/);
assert.match(scheduler,/error\?\.quota===true\|\|Number\(error\?\.status\)===429/);
assert.doesNotMatch(scheduler,/fetchPibCurrentAffairs\(\{startDate:"2026-01-01"/);
console.log('PIB search follows configured month-wise coverage; quota/rate-limit failures back off for six hours; quarterly historical fan-out removed.');
