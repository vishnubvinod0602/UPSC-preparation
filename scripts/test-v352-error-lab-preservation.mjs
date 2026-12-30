import fs from 'node:fs';
import assert from 'node:assert/strict';
const html=fs.readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
const gas=fs.readFileSync(new URL('../backend/apps-script/Google_Apps_Script_Backend.gs',import.meta.url),'utf8');
const importer=gas.slice(gas.indexOf('function importManualGeminiGsBank_'),gas.indexOf('function geminiExpectedBatchMix_'));
// Manual GS import may only write the GS pool/registry; it must never clear Error Lab records.
assert.match(importer,/geminiMcqPoolSheet_\(\)/);
assert.match(importer,/const backup=matching\.map\(x=>x\.row\)/);
assert.match(importer,/activateGeminiMcqPool_/);
assert.doesNotMatch(importer,/deleteRecord|deleteRows|deleteSheet|recordType\s*[:=]\s*["']error/i);
// Preserve the student's private Error Lab save, read, edit and retry flows.
assert.match(html,/recordType:'error'/);
assert.match(html,/function openErrorRecordForm\(id,mode='edit'\)/);
assert.match(html,/function viewErrorRecord\(/);
assert.match(html,/Error Lab save failed/);
assert.match(html,/failedErrorIndexes/);
assert.match(gas,/function appendSystemIssueLog_/);
assert.match(gas,/SYSTEM_ISSUE_LOG/);
console.log('v352 Error Lab preservation checks passed: manual GS import is isolated; private error records and retry/read/edit flows remain present.');
