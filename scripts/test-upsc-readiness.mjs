import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');
const analytics = await readFile(new URL('../public/dashdark/upsc-analytics.js', import.meta.url), 'utf8');
const readiness = html.match(/function renderPrelimsReadiness\(\)\s*\{([\s\S]*?)\n\}\n\nfunction renderRevisionEffectiveness/);
assert.ok(readiness, 'Readiness renderer must exist');
const weights = [...readiness[1].matchAll(/add\('[^']+',\s*(\d+),/g)].map(m => Number(m[1]));
assert.equal(weights.length, 9, 'Readiness index must expose nine components');
assert.equal(weights.reduce((a,b)=>a+b,0), 100, 'Readiness component weights must total 100');
assert.deepEqual(weights, [30,10,5,10,10,15,15,3,2], 'Readiness weights must prioritize exam performance and give daily MCQ accuracy a separate 5-point component');
assert.match(readiness[1], /components\.length\}\/9 components available/);
assert.match(readiness[1], /66(?:\.0)?/);
assert.match(readiness[1], /mocks\.length>=2/);
assert.match(readiness[1], /decided>=30/);
assert.match(readiness[1], /Daily Gemini MCQ accuracy/);
assert.match(readiness[1], /dailyMcqDecided>=10/);
assert.match(readiness[1], /dailyMcqCorrect\/dailyMcqDecided/);
assert.match(readiness[1], /dailyMcqDecided<10/);

assert.match(readiness[1], /pyqTopics\.size>=5/);
assert.match(readiness[1], /100-question GS full-length mock records/);
assert.match(readiness[1], /r\.recordId&&!pairedMriIds\.has\(r\.recordId\)&&!gsMockIds\.has\(r\.recordId\)/);
assert.match(readiness[1], /standaloneMri/);
assert.match(readiness[1], /pairedMriIds/);
assert.match(readiness[1], /coverage<60/);
assert.match(readiness[1], /csatTwo\.every\(r=>Number\(r\.data\.score\)>=66\)/);
assert.doesNotMatch(html + analytics, /66\.67/);
assert.match(html, /66 marks \(33%\)/);
assert.match(analytics, /lineChart\(document\.getElementById\('dashdarkCsatTrend'\),data\.csatMocks,COLORS\.secondary,66,/);

const revisions = html.match(/function scheduleSpacedRevisions\(subject,topic,baseDate\)\s*\{([\s\S]*?)\n\}/);
assert.ok(revisions, 'Spaced revision scheduler must exist');
assert.match(revisions[1], /\[\['Revision 1',1\],\['Revision 2',7\],\['Revision 3',15\],\['Final retention check',30\]\]/);
assert.match(html, /id="upsc-study-method-guide"/);
assert.match(html, /Study time logged \(last 7 days\)/);
assert.doesNotMatch(html, /weeklyGoal\s*=\s*42|42\s*hrs/);
assert.doesNotMatch(html, /PLAN_BLOCKS/);

const planMatch = html.match(/function makeDefault108Plan\(\)\s*\{\s*return\s+(\[[\s\S]*?\]);\s*\}/);
assert.ok(planMatch, 'Default 108-day plan literal must exist');
const plan = vm.runInNewContext(`(${planMatch[1]})`);
assert.equal(plan.length, 108, 'Default plan must have 108 rows');
assert.equal(plan[0].date, '2026-12-28');
assert.equal(plan[107].date, '2027-04-14');
for (let i=0;i<plan.length;i++) {
  assert.equal(plan[i].day, i+1, `Day sequence broken at row ${i+1}`);
  const d = new Date('2026-12-28T12:00:00Z'); d.setUTCDate(d.getUTCDate()+i);
  assert.equal(plan[i].date, d.toISOString().slice(0,10), `Date sequence broken at day ${i+1}`);
}
assert.match(plan[97].subject, /PTS 22/);
assert.match(plan[97].checkpoint, /PTS 23.*CSAT 05/);
assert.match(plan[97].checkpoint, /GS Comprehensive 01/);
assert.match(plan[104].subject, /PTS 24/);
assert.match(plan[104].checkpoint, /PTS 25.*CSAT 06/);
assert.match(plan[104].checkpoint, /GS Comprehensive 02/);
console.log('UPSC readiness, CSAT threshold, spaced-revision and 108-day plan tests passed.');
