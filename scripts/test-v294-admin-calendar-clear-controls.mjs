import fs from 'node:fs';
import assert from 'node:assert/strict';
const html=fs.readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
const dashboardStart=html.indexOf('<section class="admin-dashboard-home"');
const dashboardEnd=html.indexOf('<div class="admin-feature-view" hidden data-admin-view="overview"',dashboardStart);
assert(dashboardStart>=0 && dashboardEnd>dashboardStart,'Admin dashboard home exists');
const dashboard=html.slice(dashboardStart,dashboardEnd);
for(const id of ['adminCalendarScheduleControls','websiteCalendarClearSchedule','googleCalendarClearSchedule','googleCalendarMessage']){
  assert.equal((html.match(new RegExp(`id="${id}"`,'g'))||[]).length,1,`${id} appears exactly once`);
  assert(dashboard.includes(`id="${id}"`),`${id} is located in Admin Command Center dashboard`);
}
assert(dashboard.includes('onclick="clearWebsiteCalendarSchedule()"'),'Website clear action remains wired');
assert(dashboard.includes('onclick="clearGoogleCalendarSchedule()"'),'Google Calendar clear action remains wired');
const calendarStart=html.indexOf('<section class="tabpane hidden" id="tab-calendar">');
const calendarEnd=html.indexOf('<section class="tabpane hidden" id="tab-analytics">',calendarStart);
const calendar=html.slice(calendarStart,calendarEnd);
assert(!calendar.includes('id="websiteCalendarClearSchedule"'),'Website clear action removed from calendar tab');
assert(!calendar.includes('id="googleCalendarClearSchedule"'),'Google clear action removed from calendar tab');
assert(calendar.includes('id="googleCalendarSync"'),'Normal Google Calendar sync remains in calendar tab');
console.log('v294 Admin Command Center calendar-clear control tests passed');
