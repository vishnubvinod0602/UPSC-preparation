import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');
const parser = html.match(/function mriParseSectionCounts\(value\)\s*\{[\s\S]*?\n\}/);
const aggregate = html.match(/function mriAggregateCsatSection\(records,key\)\s*\{[\s\S]*?\n\}/);
assert.ok(parser, 'CSAT section parser must exist');
assert.ok(aggregate, 'CSAT weighted aggregation helper must exist');
assert.ok(html.includes('Correct / Attempted: ${counts.correct}/${counts.attempted} · Accuracy: ${accuracy}'), 'CSAT MRI PDF must display section counts as correct/attempted');
const context = vm.createContext({});
vm.runInContext(`${parser[0]}\n${aggregate[0]}\nthis.parse=mriParseSectionCounts;this.aggregate=mriAggregateCsatSection;`, context);
const parse = context.parse;
assert.deepEqual({ ...parse({ attempted: 12, correct: 9 }) }, { attempted: 12, correct: 9, valid: true });
assert.deepEqual({ ...parse({ attempted: '12', correct: '9' }) }, { attempted: 12, correct: 9, valid: true });
assert.deepEqual({ ...parse('9/12') }, { attempted: 12, correct: 9, valid: true });
assert.deepEqual({ ...parse('') }, { attempted: 0, correct: 0, valid: true });
for (const value of [
  { attempted: 4, correct: 5 }, { attempted: -1, correct: 0 },
  { attempted: 2.5, correct: 1 }, { attempted: 4, correct: -1 },
  '4/5/6', 'not recorded', null
]) assert.equal(parse(value).valid, false, `Expected invalid section counts: ${JSON.stringify(value)}`);

const records = [
  { comprehension: { attempted: 10, correct: 8 } },
  { comprehension: '2/10' }, // legacy correct/attempted string
  { comprehension: { attempted: 5, correct: 8 } }, // corrupt legacy row ignored
  { comprehension: { attempted: 0, correct: 0 } }
];
const totals = context.aggregate(records, 'comprehension');
assert.equal(totals.attempted, 20);
assert.equal(totals.correct, 10);
assert.equal(totals.recordsUsed, 2);
assert.equal(totals.accuracy, 50, 'accuracy must be weighted by total attempted, not averaged by record');

const reconcile = html.match(/function mriValidateCsatSectionTotals\(overallAttempted,overallCorrect,sections\)\s*\{[\s\S]*?\n\}/);
assert.ok(reconcile, 'CSAT exact reconciliation validator must exist');
vm.runInContext(`${reconcile[0]}\nthis.reconcile=mriValidateCsatSectionTotals;`, context);
const validate = context.reconcile;
const balanced = validate(60, 42, [
  { attempted: 20, correct: 15 },
  { attempted: 18, correct: 12 },
  { attempted: 22, correct: 15 }
]);
assert.equal(balanced.valid, true, 'attempted, correct and derived wrong totals must reconcile');
assert.equal(balanced.overallWrong, 18);
assert.equal(balanced.sectionWrong, 18);
for (const mismatch of [
  validate(60, 42, [{attempted:19,correct:15},{attempted:18,correct:12},{attempted:22,correct:15}]),
  validate(60, 42, [{attempted:20,correct:14},{attempted:18,correct:12},{attempted:22,correct:15}]),
  validate(60, 42, [{attempted:20,correct:15},{attempted:18,correct:12},{attempted:22,correct:14}])
]) assert.equal(mismatch.valid, false, 'any attempted/correct/wrong mismatch must be rejected');
assert.match(balanced.message, /match/);

console.log('CSAT MRI tests passed (legacy compatibility, weighted analytics and exact attempted/correct/wrong reconciliation).');
