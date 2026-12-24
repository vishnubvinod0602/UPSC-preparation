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
