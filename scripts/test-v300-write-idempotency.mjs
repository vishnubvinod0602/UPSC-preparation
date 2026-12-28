import fs from 'node:fs';
import assert from 'node:assert/strict';
const gs=fs.readFileSync('backend/apps-script/Google_Apps_Script_Backend.gs','utf8');
assert.ok(gs.includes('const matching = [];') && gs.includes('verify.length!==1'),'MCQ registry must retain and verify one active row per bank/date/day key');
assert.ok(gs.includes('deduplicatedRows: Math.max(0,matches.length-1)'),'Weekly report upsert must report duplicate consolidation');
assert.ok(gs.includes('sheet.deleteRow(r)'),'Weekly report duplicates must be physically consolidated');
assert.ok(gs.includes('verified:true'),'Telegram checklist toggle must return verified state');
assert.ok(gs.includes('matches.forEach(rowNumber=>sh.getRange(rowNumber,4,1,2).setValues([[desired,now]]))'),'Checklist upsert must update all legacy duplicates without deleting student progress during save');
console.log('v300 write-idempotency static tests passed.');
