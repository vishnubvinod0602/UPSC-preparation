import fs from "node:fs";
import assert from "node:assert/strict";

const source = fs.readFileSync(new URL("../netlify/functions/gemini-daily-mcq-scheduler.mjs", import.meta.url), "utf8");
assert.match(source, /const APPS_SCRIPT_TIMEOUT_MS = 20 \* 1000;/, "Apps Script scheduler calls must allow 20 seconds for transient Google latency");
assert.match(source, /signal:AbortSignal\.timeout\(APPS_SCRIPT_TIMEOUT_MS\)/, "Apps Script calls must use the bounded scheduler timeout");
assert.doesNotMatch(source, /AbortSignal\.timeout\(9000\)/, "The old 9-second timeout must not return");
const netlify = fs.readFileSync(new URL("../netlify.toml", import.meta.url), "utf8");
assert.match(netlify, /\[functions\."gemini-daily-mcq-scheduler"\][\s\S]*?schedule = "\*\/5 \* \* \* \*"/, "The scheduler must continue to run every five minutes");
console.log("PASS: scheduler checkpoint request timeout is 20 seconds and five-minute automatic retry schedule is retained.");
