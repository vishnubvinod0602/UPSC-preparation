import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const root=process.cwd();
const html=fs.readFileSync(path.join(root,'public/index.html'),'utf8');
const css=fs.readFileSync(path.join(root,'public/dashdark/upsc-v239-feature-navigation.css'),'utf8');
const sw=fs.readFileSync(path.join(root,'public/sw.js'),'utf8');
assert.match(html,/function showTab\s*\(/,'feature navigation controller missing');
assert.match(html,/workspace-feature-focus/,'feature focus state missing');
assert.match(html,/workspace-back-dashboard/,'return-to-dashboard control missing');
assert.match(html,/Back to website dashboard/,'dashboard return label missing');
assert.match(css,/workspace-feature-focus/,'responsive feature focus styling missing');
assert.match(css,/workspace-back-dashboard/,'dashboard return styling missing');
assert.match(sw,/upsc-studio-shell-v367/,'service worker cache must be versioned');
assert.match(sw,/upsc-v239-feature-navigation\.css/,'navigation stylesheet must be precached');
for (const id of ['dashboard','syllabus','subjectTracker','plan108','mcq','resources','progress','timer','mri','mocks','csatmock','errors','csat','pyq','revision','questionBank','calendar','analytics','weeklyReport','records','settings','help']) {
  assert.match(html,new RegExp('data-tab="'+id+'"'),`navigation entry missing: ${id}`);
  assert.match(html,new RegExp('id="tab-'+id+'"'),`feature panel missing: ${id}`);
}
assert.match(html,/workspace-feature-focus#workspace|workspace-feature-focus/);
console.log('Current full-site navigation and dashboard-preservation contracts passed.');
