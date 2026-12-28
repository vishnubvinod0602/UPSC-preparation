import fs from 'node:fs';import assert from 'node:assert/strict';
const html=fs.readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
const gs=fs.readFileSync(new URL('../backend/apps-script/Google_Apps_Script_Backend.gs',import.meta.url),'utf8');
const api=fs.readFileSync(new URL('../netlify/functions/api.mjs',import.meta.url),'utf8');
assert.match(html,/id="adminSpreadsheetCleanup"/);assert.match(html,/adminSpreadsheetCleanupScan\(\)/);assert.match(html,/adminSpreadsheetCleanupRun\(\)/);
assert.match(gs,/function adminSpreadsheetCleanupPlan_\(user\)/);assert.match(gs,/function adminSpreadsheetCleanupRun_\(user,args\)/);assert.match(gs,/requireAdmin_\(user\)/);assert.match(gs,/AdminCleanupArchive/);assert.match(gs,/CLEANUP SAFE DUPLICATES/);
assert.match(api,/adminSpreadsheetCleanupPreview.*adminSpreadsheetCleanupRun/s);
for(const protectedName of ['EncryptedRecords','GEMINI_MCQ_CLAIMS','CURRENT_AFFAIRS_CLAIMS','CURRENT_AFFAIRS_DAILY','CURRENT_AFFAIRS_QBANK','GEMINI_MCQ_POOL','GEMINI_CSAT_POOL'])assert.ok(gs.includes(protectedName),`protected ${protectedName}`);
console.log('v301 admin spreadsheet cleanup tests passed');
