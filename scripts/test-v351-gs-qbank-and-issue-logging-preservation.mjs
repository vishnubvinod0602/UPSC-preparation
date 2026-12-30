import fs from 'node:fs';
import assert from 'node:assert/strict';
const html=fs.readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
const api=fs.readFileSync(new URL('../netlify/functions/api.mjs',import.meta.url),'utf8');
const gas=fs.readFileSync(new URL('../backend/apps-script/Google_Apps_Script_Backend.gs',import.meta.url),'utf8');
// Manual Excel publishing must use the exact same durable GS pool and activation path as generated banks.
const importer=gas.slice(gas.indexOf('function importManualGeminiGsBank_'),gas.indexOf('function geminiExpectedBatchMix_'));
assert.match(importer,/const backup=matching\.map\(x=>x\.row\)/);
assert.match(importer,/Same planner date\/revision is a deliberate replacement/);
assert.match(importer,/Replacement bank read-back verification failed/);
assert.match(importer,/previous questions were restored/);
assert.match(importer,/activateGeminiMcqPool_\(\[ctx\]\)/);
assert.match(importer,/geminiMcqPoolSheet_\(\)/);
assert.match(importer,/geminiMcqRowIsCurrentRevision_/);
// Student QBank retrieval must continue to read the same sheet, use date/day registry selection,
// preserve claims and deliver the existing 10-question batches from the 40-question pool.
const studentRead=gas.slice(gas.indexOf('function readDailyMcqBatch_'),gas.indexOf('// Durable scheduler checkpoint'));
assert.match(studentRead,/geminiMcqPoolSheet_\(\)/);
assert.match(studentRead,/geminiMcqResolvePublishedPoolKey_\(ctx,allRows\)/);
assert.match(studentRead,/geminiMcqClaimsSheet_\(\)/);
assert.match(studentRead,/required:10/);
assert.match(gas,/if\(action==="getGeminiMcqPool"\)return getGeminiMcqPool_\(user,args\)/);
assert.match(gas,/if\(action==="claimGeminiMcqBatch"\)return claimGeminiMcqBatch_\(user,args\)/);
// Existing central issue ledger must continue recording API failures, with redaction and bounded metadata.
assert.match(api,/await appsScript\("appendSystemIssueLog"/);
assert.match(api,/System logger/);
assert.match(gas,/function appendSystemIssueLog_/);
assert.match(gas,/function safeIssueText_/);
assert.match(gas,/SYSTEM_ISSUE_LOG/);
// Manual publisher must not bypass normal API routing / admin authorization.
assert.match(api,/action === "importManualGeminiGsBank"[\s\S]*?await requireAdmin\(event\)/);
assert.match(html,/gas\('importManualGeminiGsBank'/);
console.log('v351 GS manual import preserves existing QBank storage, activation, student retrieval, 10-question claim flow and central issue logging');
