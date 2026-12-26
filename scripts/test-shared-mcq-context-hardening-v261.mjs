import fs from 'node:fs';
import assert from 'node:assert/strict';
const gs=fs.readFileSync('netlify/functions/gemini-daily-mcq-scheduler.mjs','utf8');
const csat=fs.readFileSync('netlify/functions/gemini-daily-csat-scheduler.mjs','utf8');
for (const [name,source] of [['GS',gs],['CSAT',csat]]) {
  assert.ok(source.includes('function buildSharedMcqContext(plan, isoDate)'),`${name}: canonical context builder missing`);
  assert.ok(source.includes('Number.isInteger(rawDay) && rawDay >= 1 && rawDay <= 108'),`${name}: planner day validation missing`);
  assert.ok(source.includes('String(plan?.date || "").trim() === date'),`${name}: exact IST date validation missing`);
  assert.ok(source.includes('date, revisionDate: date, day: hasPlannerDay ? rawDay : 0'),`${name}: date/revision/day normalization missing`);
  assert.ok(source.includes('subject: hasPlannerDay ? String(plan.subject).trim() : FALLBACK_SUBJECT'),`${name}: fallback subject missing`);
  assert.ok(source.includes('focus: hasPlannerDay ? String(plan.focus).trim() : FALLBACK_FOCUS'),`${name}: fallback focus missing`);
}
assert.ok(csat.includes('const gsContext={...buildSharedMcqContext(plan,revisionDate),count:40}'));
console.log('v267 GS/CSAT shared MCQ context hardening checks passed.');
