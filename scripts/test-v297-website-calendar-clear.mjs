import fs from 'node:fs';
import assert from 'node:assert/strict';
const html=fs.readFileSync('public/index.html','utf8');
const sw=fs.readFileSync('public/sw.js','utf8');
const pkg=JSON.parse(fs.readFileSync('package.json','utf8'));
assert.match(pkg.version,/^1\.0\.\d+$/);
assert.match(sw,/upsc-studio-shell-v379/);
// The cleared tombstone must take precedence over stale plan108 data in every calendar renderer/export path.
assert.equal((html.match(/sharedMasterPlan\.calendarScheduleCleared\?\[\]:\(Array\.isArray\(sharedMasterPlan\.plan108\)/g)||[]).length,3);
const clear=html.slice(html.indexOf('async function clearWebsiteCalendarSchedule()'),html.indexOf('async function clearGoogleCalendarSchedule()'));
for(const token of ['calendarScheduleCleared:true','delete next.plan108','replaceRecord(existing,next)','refreshAll({throwOnError:true})','calendarScheduleClearedAt','renderCalendar()','render108DayPlanCalendar()']) assert.ok(clear.includes(token),`clear flow missing ${token}`);
assert.match(html,/importantDates:Array\.isArray\(sharedMasterPlan\.importantDates\)\?sharedMasterPlan\.importantDates:\[\],calendarScheduleCleared:false/);
console.log('v297 website calendar clear precedence, persistence verification, manual re-enable and service-worker cache tests passed.');
