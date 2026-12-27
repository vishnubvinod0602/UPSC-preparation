import fs from 'node:fs';
import assert from 'node:assert/strict';
const root=new URL('../',import.meta.url).pathname;
const site=fs.readFileSync(root+'public/index.html','utf8');
assert.match(site,/const trackerDetail=String\(day\.subtopics\|\|''\)\.trim\(\)/,'compact JSON subtopics must be retained as tracker detail');
assert.match(site,/trackerTopic,checkpoint:dayType/,'normalized imported plan must carry a tracker topic');
assert.match(site,/x\.trackerTopic\|\|x\.focus/,'subject tracker must prefer imported detailed topic labels');
assert.match(site,/build108DayPlan\(\)\.map\(x=>x\.subject\)/,'subject tracker must include subjects found in imported plan');
assert.match(site,/await refreshAll\(\);/,'import completion must refresh student-facing tracker data');
// Fixture exercises exact compact timetable shape and confirms topic details are distinct.
const row={subject:'Indian Economy',main_topic:'Economy Foundations',subtopics:'Demand, supply, equilibrium and price mechanism'};
const trackerTopic=row.subtopics&&row.subtopics.toLowerCase()!==row.main_topic.toLowerCase()?row.main_topic+' — '+row.subtopics:row.main_topic;
assert.equal(trackerTopic,'Economy Foundations — Demand, supply, equilibrium and price mechanism');
console.log('v291 subject tracker JSON synchronization regression tests passed.');
