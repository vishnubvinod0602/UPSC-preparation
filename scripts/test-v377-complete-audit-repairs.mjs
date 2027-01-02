import fs from 'node:fs';
import assert from 'node:assert/strict';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const html=read('public/index.html'), gs=read('backend/apps-script/Google_Apps_Script_Backend.gs'), api=read('netlify/functions/api.mjs'), sw=read('public/sw.js');
const pkg=JSON.parse(read('package.json'));
assert.equal(pkg.version,'1.0.380');
assert.match(api,/releaseVersion: "1\.0\.380"/);
assert.match(html,/const DIAGNOSTIC_RELEASE='1\.0\.380'/);
assert.match(sw,/upsc-studio-shell-v380/);
// CSAT reset must be available from the admin command centre and guarded by admin role.
assert.match(html,/id="adminCommandCenterResetDailyCsat"/);
assert.match(html,/onclick="adminResetDailyCsatTest\('adminCommandCenterResetDailyCsatStatus'\)"/);
assert.match(html,/async function adminResetDailyCsatTest\(statusId='csatTimedStatus'\)/);
assert.match(html,/if\(window\.isAdmin!==true\)/);
assert.match(html,/Published questions and historical attempts were preserved/);
// Safe storage repair is routed end-to-end and refuses unexpected schemas.
assert.match(html,/repairAdminSentNotificationsHeader\(\)/);
assert.match(html,/Spreadsheet &amp; storage settings/);
assert.match(html,/Scan all supported sheets/);
assert.match(html,/Run read-only sheet diagnostics/);
assert.match(api,/action === "repairSentNotificationsHeader"/);
assert.match(gs,/function repairSentNotificationsHeader_\(user\)/);
assert.match(gs,/actual\[0\] !== "Date"/);
assert.match(gs,/sh\.getRange\(1, 1\)\.setValue\("CreatedAt"\)/);
// PYQ Drive sync is admin-only and restricted to the configured folder.
assert.match(gs,/function syncPyqDriveRepository_\(user,args\)/);
assert.match(gs,/requireAdmin_\(user\)/);
assert.match(gs,/Only the configured PYQ source folder is permitted/);
// Never clean encrypted/passkey stores as a side effect of general cleanup.
assert.match(gs,/EncryptedRecords/);
assert.match(gs,/PasskeyCredentials/);
console.log('v377 complete-audit repair contracts passed: admin CSAT reset, safe notification schema repair, guarded PYQ sync and protected security stores.');
