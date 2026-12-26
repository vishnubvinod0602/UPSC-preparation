import fs from "node:fs";
import assert from "node:assert/strict";
const gs=fs.readFileSync("netlify/functions/gemini-daily-mcq-scheduler.mjs","utf8");
const cs=fs.readFileSync("netlify/functions/gemini-daily-csat-scheduler.mjs","utf8");
for (const [name,src] of [["GS",gs],["CSAT",cs]]) {
  assert.ok(src.includes("function buildSharedMcqContext(plan, isoDate)"),`${name}: canonical context builder missing`);
  assert.ok(src.includes("date, revisionDate: date, day: hasPlannerDay ? rawDay : 0"),`${name}: date/revision/day normalization missing`);
  assert.ok(src.includes("subject: hasPlannerDay ? String(plan.subject).trim() : FALLBACK_SUBJECT"),`${name}: fallback subject missing`);
  assert.ok(src.includes("focus: hasPlannerDay ? String(plan.focus).trim() : FALLBACK_FOCUS"),`${name}: fallback focus missing`);
}
assert.ok(gs.includes("buildSharedMcqContext(plan,date)"));
assert.ok(cs.includes("buildSharedMcqContext(plan,revisionDate)"));
assert.ok(cs.includes("const gsContext={...buildSharedMcqContext(plan,revisionDate),count:40}"));
console.log("v267 canonical GS/CSAT MCQ context regression checks passed.");
