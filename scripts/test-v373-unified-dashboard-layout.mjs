import fs from 'node:fs';
import assert from 'node:assert/strict';
const html=fs.readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
for (const id of ['tab-dashboard','tab-resources','tab-questionBank','tab-plan108','tab-mcq','tab-subjectTracker','tab-syllabus','tab-timer','tab-progress','tab-mocks','tab-csatmock','tab-errors','tab-csat','tab-pyq','tab-revision','tab-calendar','tab-analytics','tab-weeklyReport','tab-help','tab-settings','tab-records','tab-mri','tab-admin']) assert.match(html,new RegExp(`id="${id}"`),`missing workspace ${id}`);
assert.match(html,/v373-unified-dashboard-layout/);
assert.match(html,/const DIAGNOSTIC_RELEASE='1\.0\.379'/);
assert.match(html,/Study time activity/);
console.log('v373 unified dashboard layout checks passed');
