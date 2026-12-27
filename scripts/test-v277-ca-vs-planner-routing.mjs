import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
const api = await readFile(new URL('netlify/functions/api.mjs', root), 'utf8');
const html = await readFile(new URL('public/index.html', root), 'utf8');
const gs = await readFile(new URL('backend/apps-script/Google_Apps_Script_Backend.gs', root), 'utf8');
const gsScheduler = await readFile(new URL('netlify/functions/gemini-daily-mcq-scheduler.mjs', root), 'utf8');
const csatScheduler = await readFile(new URL('netlify/functions/gemini-daily-csat-scheduler.mjs', root), 'utf8');

const routeStart = api.indexOf('if (action === "getDailyConceptMcqBatch")');
const routeEnd = api.indexOf('\n    if (action === "googleCalendarStatus")', routeStart);
assert.ok(routeStart >= 0 && routeEnd > routeStart, 'daily MCQ route exists');
const route = api.slice(routeStart, routeEnd);
assert.match(route, /getTelegramDailyPlan/, 'daily MCQ resolves selected date through published planner');
assert.match(route, /subject:String\(plan\.subject\)/, 'daily MCQ subject comes from authoritative planner');
assert.match(route, /focus:String\(plan\.focus\)/, 'daily MCQ focus comes from authoritative planner');
assert.match(route, /day/, 'daily MCQ plan day comes from authoritative planner');
assert.match(route, /readDailyMcqBatch/, 'daily MCQ reads the planner-specific MCQ bank');
assert.match(route, /readDailyCurrentAffairsBatch/, 'CA JSON is now an explicit separate component of the combined daily bundle');
assert.match(route, /missing-planner/, 'missing planner dates receive the CA + CSAT fallback without planner GS');
assert.match(gsScheduler, /buildSharedMcqContext\(plan,date\)/, 'daily generator uses the published planner row');
assert.match(gsScheduler, /if\(!hasTodayPlan\)/, 'daily generator stops if the selected date has no plan');
assert.doesNotMatch(gsScheduler, /prepareCurrentAffairsDailyBank|current_affairs_fallback|isCsatPlan/, 'daily GS generation never substitutes the CA bank');
assert.match(csatScheduler, /getGeminiMcqPool/, 'CSAT scheduler can gate non-CSAT days on the planner GS bank');
assert.doesNotMatch(csatScheduler, /getCurrentAffairsQuestionBankStatus|prepareCurrentAffairsDailyBank|phase:"Daily Current Affairs"/, 'CSAT generation remains independent of the imported CA bank');

assert.match(html, /sourceBankId:String\(parsed\.bankId\|\|''\)/, 'CA source bankId is retained as metadata');
assert.match(html, /file_name:String\(source\.file_name\|\|source\.fileName\|\|''\)/, 'CA source PDF filename is retained');
assert.match(html, /Daily planner MCQs: NOT affected by this import/, 'CA import preview explicitly promises separation');
assert.match(html, /planner-subject GS/, 'daily MCQ UI explains planner ownership');
assert.match(gs, /sourceFileName:String\(source\.file_name\|\|source\.fileName\|\|""\)/, 'Apps Script stores CA source filename');
assert.match(gs, /sourceMonth:String\(q\.month\|\|""\)/, 'Apps Script stores CA month metadata');
assert.match(gs, /sourcePage:String\(source\.page_reference\|\|source\.pages\|\|""\)/, 'Apps Script stores CA page metadata');

console.log('v277 Current Affairs isolation and planner-date subject routing passed.');
