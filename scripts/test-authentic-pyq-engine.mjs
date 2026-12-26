import fs from 'node:fs';
import assert from 'node:assert/strict';
const gas=fs.readFileSync('backend/apps-script/Google_Apps_Script_Backend.gs','utf8');
const api=fs.readFileSync('netlify/functions/api.mjs','utf8');
const html=fs.readFileSync('public/index.html','utf8');
const manifest=JSON.parse(fs.readFileSync('backend/apps-script/appsscript.json','utf8'));
for(const action of ['getPyqRepositoryStatus','syncPyqDriveRepository','createPyqMock','startPyqMock','submitPyqMock','getPyqMockHistory']){
  assert.match(gas,new RegExp('action==="'+action+'"'));
  assert.match(api,new RegExp('action === "'+action+'"'));
}
assert.match(gas,/requireAdmin_\(user\); const requested=/,'Drive import must be admin-only');
assert.match(gas,/getFolderById\(PYQ_DRIVE_FOLDER_ID_\)/);
assert.doesNotMatch(gas,/DriveApp\.getFileById\([^)]*\)\.set/,'Importer must not mutate Drive files');
assert.match(gas,/q\.options\.length!==4/);
assert.match(gas,/rows\.length<pyqRequired/,'Full mocks must fail closed when authentic PYQ allocation is insufficient');
assert.match(gas,/gemini\.length<geminiRequired/,'Full mocks must fail closed when saved Gemini allocation is insufficient');
assert.match(gas,/QuestionsSnapshotJSON/,'Mixed-source answer keys must be snapshotted per attempt');
assert.match(gas,/correctMark=paper==="GS"\?2:2\.5/);
assert.match(gas,/wrongMark=paper==="GS"\?-2\/3:-5\/6/);
assert.match(html,/Authentic PYQ repository &amp; full-length mock engine/);
assert.match(html,/80% authentic questions imported/);
assert.match(html,/q\.sourceLabel/);
assert.ok(manifest.oauthScopes.includes('https://www.googleapis.com/auth/drive.readonly'),'Drive importer needs read-only OAuth scope');
assert.match(gas,/LockService\.getScriptLock\(\)/,'Importer and mock writes must be serialized');
assert.match(gas,/Date\.now\(\)>started\+120\*60000\+30000/,'Mock deadline must be enforced server-side');
assert.match(gas,/Unexpected question ID in submitted answers/,'Submission must reject foreign question IDs');
assert.match(html,/authenticPyqClock/,'Mock UI must show a countdown');
assert.match(html,/loadAuthenticPyqHistory/,'Mock history must be accessible in the UI');
console.log('Authentic PYQ repository and mock-engine policy checks passed.');
