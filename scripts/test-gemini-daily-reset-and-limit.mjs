import fs from "node:fs";
import assert from "node:assert/strict";

const scheduler = fs.readFileSync("netlify/functions/gemini-daily-mcq-scheduler.mjs", "utf8");
const backend = fs.readFileSync("backend/apps-script/Google_Apps_Script_Backend.gs", "utf8");
const netlify = fs.readFileSync("netlify.toml", "utf8");

assert.match(scheduler, /timeZone:\s*"Asia\/Kolkata"/, "daily rollover must use India time");
assert.match(scheduler, /revisionDate:\s*date/, "each India date must get a new pool revision key");
assert.match(scheduler, /if\(bankCount>=TARGET_COUNT\)[\s\S]*?generation_limit[\s\S]*?if\(bankCount<TARGET_COUNT\)/, "40-question hard stop must occur before Gemini generation");
assert.match(backend, /"GEMINI_MCQ_SCHEDULER_"\+date/, "scheduler checkpoint must be isolated by date");
assert.match(backend, /if\(existing>=40\)return \{ok:true,created:false,count:existing\}/, "Apps Script must refuse appends after 40 questions");
assert.match(netlify, /schedule = "\*\/5 \* \* \* \*"/, "five-minute retry cadence must remain active so midnight generation and transient retries work");
assert.match(scheduler, /UTC\+05:30|18:30 UTC/, "midnight IST cron alignment must be documented");

console.log("PASS: Gemini generation stops at 40 questions per IST date and restarts with a fresh bank/checkpoint on the next IST date (midnight). Five-minute retries are retained.");

assert.match(scheduler, /const candidateDay=Number\(plan\?\.day\);[\s\S]*?Number\.isInteger\(candidateDay\)[\s\S]*?plan=\{day:0,date,phase:"Daily Current Affairs",subject:"Current Affairs"/, "an unplanned date must use a same-day Current Affairs bank rather than a future plan");
assert.doesNotMatch(scheduler, /getNextTelegramDailyPlan/, "the GS scheduler must never borrow a future planner row");
assert.match(backend, /isCurrentAffairsFallback=day===0&&\/\^current affairs\$\/i\.test\(subject\)/, "the Apps Script bank key must explicitly allow day zero only for same-day Current Affairs fallback");
assert.match(backend, /String\(c\.day\?\?\"\"\)/, "day zero must remain part of the immutable bank key");
assert.doesNotMatch(fs.readFileSync("netlify/functions/gemini-daily-csat-scheduler.mjs", "utf8"), /getNextTelegramDailyPlan/, "the CSAT gate must use the same-day context, not a future planner row");

assert.match(backend, /function geminiCsatPoolKey_\(ctx\)[\s\S]*?Number\(day\)<0/, "same-day Current Affairs fallback must be accepted by the CSAT bank key too");

assert.match(backend, /geminiMcqCreatedDateIst_\(value\)/, "bank-full count must use the latest CreatedAt IST date");
assert.match(backend, /currentMatching=matching\.filter\(x=>geminiMcqRowIsCurrentRevision_/, "only rows created on today's revision date may count toward the full-bank limit");
assert.match(backend, /staleDateRowsRemoved/, "stale rows under a reused bank key must be replaced, not reported as a full bank");
