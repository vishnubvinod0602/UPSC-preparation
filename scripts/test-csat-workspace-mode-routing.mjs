import fs from "node:fs";
import assert from "node:assert/strict";

const html = fs.readFileSync("public/index.html", "utf8");
const api = fs.readFileSync("netlify/functions/api.mjs", "utf8");
const start = html.slice(html.indexOf("async function startDailyCsatChallenge"), html.indexOf("async function loadNextDailyCsatBatch"));
assert.match(start, /if\(!plan\.date\)\{const selected=getDailyMcqPlanDay\(\);if\(selected\)plan=/, "CSAT workspace must resolve any selected planner row, including GS days");
assert.match(start, /const requestContext=\{date:plan\.date,day:Number\(plan\.day\)\|\|0/, "CSAT request must support date-only lookup when no planner day is selected in the UI");
assert.match(start, /miniMode=result\.miniMode===true/, "client must use server-authoritative CSAT full/mini mode");
assert.match(start, /result\.questions\.length!==\(miniMode\?4:10\)/, "client must validate the correct server-selected batch size");
assert.match(api, /const requestedDay = Number\(request\.day\) \|\| 0/, "API must allow optional client planner day");
assert.match(api, /miniMode:context\.bankMode==="mini", bankMode:context\.bankMode/, "API pending response must include authoritative CSAT bank mode");
assert.match(html, /v228-csat-runtime-and-dashboard-compact/, "compact dashboard override must be included");
assert.doesNotMatch(html, /5 logical reasoning questions · 3 quantitative aptitude questions/, "stale CSAT mix copy must be removed");
console.log("CSAT workspace routing, 4/10 mode handling, date-only planner lookup and compact dashboard tests passed.");
