import fs from 'node:fs';
import assert from 'node:assert/strict';
const gs=fs.readFileSync('netlify/functions/gemini-daily-mcq-scheduler.mjs','utf8');
const csat=fs.readFileSync('netlify/functions/gemini-daily-csat-scheduler.mjs','utf8');
for (const [name,source] of [['GS',gs],['CSAT',csat]]) {
  assert.match(source,/Number\.isInteger\(candidateDay\)/,`${name} must reject fractional/non-numeric planner days`);
  assert.match(source,/candidateDay>=1&&candidateDay<=108/,`${name} must accept only planner days 1–108`);
  assert.match(source,/String\(plan\.date\|\|""\)\.trim\(\)/,`${name} must validate the exact IST plan date`);
  assert.match(source,/String\(plan\.subject\|\|""\)\.trim\(\)&&String\(plan\.focus\|\|""\)\.trim\(\)/,`${name} must require nonempty subject and focus`);
  assert.match(source,/day:hasTodayPlan\?Number\(plan\.day\):0/,`${name} must explicitly normalize the shared-bank day`);
  assert.match(source,/subject:String\(plan\.subject\|\|"Current Affairs"\)\.trim\(\)/,`${name} must provide a safe Current Affairs fallback subject`);
  assert.match(source,/focus:String\(plan\.focus\|\|"UPSC-relevant developments from official PIB releases; connect current developments to relevant GS concepts\."\)\.trim\(\)/,`${name} must provide a safe fallback focus`);
}
console.log('v261 GS/CSAT shared MCQ context hardening checks passed.');
