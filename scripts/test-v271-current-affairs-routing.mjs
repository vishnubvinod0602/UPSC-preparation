import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const root=new URL("../",import.meta.url);
const gs=await readFile(new URL("backend/apps-script/Google_Apps_Script_Backend.gs",root),"utf8");
const api=await readFile(new URL("netlify/functions/api.mjs",root),"utf8");
const mcq=await readFile(new URL("netlify/functions/gemini-daily-mcq-scheduler.mjs",root),"utf8");
const csat=await readFile(new URL("netlify/functions/gemini-daily-csat-scheduler.mjs",root),"utf8");
const html=await readFile(new URL("public/index.html",root),"utf8");
assert.match(gs,/function publishCurrentAffairsQuestionBank_/);
assert.match(gs,/function deleteCurrentAffairsQuestionBank_/);
assert.match(gs,/function prepareCurrentAffairsDailyBank_/);
assert.match(gs,/function readDailyCurrentAffairsBatch_/);
assert.match(gs,/CURRENT_AFFAIRS_QBANK/);
assert.match(api,/publishCurrentAffairsQuestionBank/);
assert.match(api,/readDailyCurrentAffairsBatch/);
assert.ok(api.includes("isCsatPlannerDayApi_(authoritativePlan)"));
assert.ok(mcq.includes("if (isCsatPlan)"));
assert.match(mcq,/geminiCalled:false/);
assert.match(csat,/getCurrentAffairsQuestionBankStatus/);
assert.ok(csat.includes("if(fullMode)"));
assert.match(html,/publishCurrentAffairsQuestionBank/);
console.log("v271 Current Affairs / CSAT-day routing static integration checks passed.");

// Student GS entry point must not launch CSAT UI on CSAT planner days.
// It must route both day types through the server-authoritative GS endpoint.
const gsEntry=html.match(/async function generateDailyConceptMcqs\(\)\s*\{[\s\S]*?\n\}\nwindow\.generateDailyConceptMcqs/);
assert.ok(gsEntry,"Daily GS entry point is present");
assert.ok(gsEntry[0].includes("gas('getDailyConceptMcqBatch',request)"));
assert.ok(!gsEntry[0].includes("startDailyCsatChallenge("),"GS button must not launch CSAT challenge");
assert.ok(gsEntry[0].includes("ADMIN_CURRENT_AFFAIRS_JSON"),"CSAT-day Current Affairs bank status is explained");
assert.ok(gsEntry[0].includes("Get 10 Current Affairs GS questions"),"CSAT-day button label identifies GS Current Affairs");
assert.ok(html.includes("function startDailyCsatChallenge"),"Dedicated CSAT flow remains available");
assert.ok(api.includes('readDailyCurrentAffairsBatch'),"Server resolves CA source for CSAT planner days");
assert.ok(api.includes('readDailyMcqBatch'),"Server resolves Gemini GS bank for non-CSAT days");
