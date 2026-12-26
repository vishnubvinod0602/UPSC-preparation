import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const root=process.cwd();
const html=fs.readFileSync(path.join(root,'public/index.html'),'utf8');
const css=fs.readFileSync(path.join(root,'public/dashdark/upsc-v239-feature-navigation.css'),'utf8');
const sw=fs.readFileSync(path.join(root,'public/sw.js'),'utf8');
assert.match(html,/id="v240-dashboard-preserved-navigation"/,'full-site navigation controller missing');
assert.match(html,/workspace-feature-launcher/,'feature launcher class missing');
assert.match(html,/Back to website dashboard/,'feature return navigation missing');
assert.match(html,/card\.addEventListener\('click',\(\)=>window\.showTab\(key\)\)/,'launcher buttons must open their matching feature');
assert.match(html,/document\.querySelectorAll\('#workspace > \.tabpane'\)/,'feature pages must be handled individually');
assert.doesNotMatch(css,/#workspaceSidebar\s*\{[^}]*display\s*:\s*none/i,'original sidebar must remain visible');
assert.match(html,/const dashboardEnd=existingDashboardContent\[existingDashboardContent\.length-1\]/,'feature launcher must be appended after existing dashboard content');
assert.match(css,/workspace-feature-launcher/,'responsive launcher styling missing');
assert.match(sw,/upsc-studio-shell-v244/,'service worker cache must be versioned');
assert.match(sw,/upsc-v239-feature-navigation\.css/,'new navigation stylesheet must be precached');
for (const id of ['dashboard','syllabus','subjectTracker','plan108','mcq','resources','progress','timer','mri','mocks','csatmock','errors','csat','pyq','revision','questionBank','calendar','analytics','weeklyReport','records','settings','help']) {
  assert.match(html,new RegExp('data-tab="'+id+'"'),`navigation entry missing: ${id}`);
}
assert.match(css,/preserve the original website dashboard and sidebar layout/i,'original dashboard layout preservation comment missing');
console.log('Dashboard-preserved navigation tests passed.');
