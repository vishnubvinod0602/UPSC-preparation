import fs from 'node:fs';
import assert from 'node:assert/strict';
const html=fs.readFileSync(new URL('../public/index.html', import.meta.url),'utf8');
const css=fs.readFileSync(new URL('../public/dashdark/upsc-admin-command-centre-v235.css', import.meta.url),'utf8');
const keys=['overview','questionbank','ai','students','passkeys','diagnostics','communications','examinations','academic'];
assert.match(html,/class="admin-dashboard-home"/,'Admin dashboard must exist');
for(const key of keys){
  const re=new RegExp(`<div class="admin-feature-view" hidden data-admin-view="${key}"`);
  assert.match(html,re,`Feature view ${key} must start hidden`);
  assert.match(html,new RegExp(`data-admin-view="${key}"[\\s\\S]*?adminShowDashboard\\(\\)`),`Feature ${key} must provide a return-to-dashboard control`);
}
assert.doesNotMatch(html,/<nav class="admin-command-nav"/,'Old always-visible admin nav must be removed');
assert.match(html,/dashboard\.hidden=selected!=='dashboard'/,'Dashboard must hide while a feature is open');
assert.match(html,/panel\.hidden=!active/,'Only selected feature panel may be visible');
assert.match(html,/targetViews\s*=\s*\{/,'Dashboard buttons must map to feature views');
assert.match(html,/adminQuestionBankCard:'questionbank'/,'PYQ management must have its own feature view');
assert.match(css,/\.admin-feature-view\[hidden\]\{display:none!important\}/,'Hidden feature panels must not flash');
assert.match(html,/function\(\)\{[\s\S]*?setAdminView\('dashboard'\)/,'Admin view must default to dashboard');
console.log('Admin dashboard exclusive-view tests passed.');
