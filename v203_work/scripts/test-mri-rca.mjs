import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');
const match = html.match(/function mriParseQuestionNumbers\(raw\)\s*\{[\s\S]*?\n\}/);
assert.ok(match, 'MRI question-number parser must exist');
const context = vm.createContext({});
vm.runInContext(`${match[0]}; this.parse = mriParseQuestionNumbers;`, context);
const parse = context.parse;

const empty = parse('');
assert.equal(empty.valid, true);
assert.equal(empty.count, 0);
assert.deepEqual(Array.from(empty.numbers), []);

const normal = parse('Q1, 3-5; 8');
assert.equal(normal.valid, true);
assert.equal(normal.count, 5);
assert.deepEqual(Array.from(normal.numbers), [1, 3, 4, 5, 8]);

const repeated = parse('2, 2, 2-3');
assert.equal(repeated.valid, true);
assert.equal(repeated.count, 2, 'duplicate question numbers within one reason must be counted once');
assert.deepEqual(Array.from(repeated.numbers), [2, 3]);

const invalid = parse('1, two, 3');
assert.equal(invalid.valid, false);
assert.match(invalid.error, /Invalid entry/);

const invalidRange = parse('5-2');
assert.equal(invalidRange.valid, false);
assert.match(invalidRange.error, /Invalid range/);

console.log('MRI RCA parser tests passed (ranges, Q-prefix, duplicates and invalid entries).');
