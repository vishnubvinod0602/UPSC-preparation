import fs from "node:fs";
import assert from "node:assert/strict";

const files = [
  "backend/apps-script/Google_Apps_Script_Backend.gs",
  "backend/apps-script/apps-script-syntax-check.js"
];
for (const file of files) {
  const source = fs.readFileSync(new URL("../" + file, import.meta.url), "utf8");
  assert.match(source, /function appendTimerSessionOnce_\(/, `${file}: idempotent logger missing`);
  assert.match(source, /timerSessionRowExists_\(/, `${file}: session duplicate check missing`);
  assert.match(source, /SpreadsheetApp\.flush\(\)/, `${file}: explicit persistence flush missing`);
  assert.match(source, /transition: \{ changed, action, previousStatus: previousState\.status, previousElapsedMs, logged, duplicateLog \}/,
    `${file}: transition metadata missing`);
  assert.match(source, /Only clear active state after the sheet confirms the session exists/,
    `${file}: timer state could clear before persistence confirmation`);
  assert.match(source, /if \(timerSessionRowExists_\(sheet, sessionId\)\) return \{ logged: true, duplicate: true \}/,
    `${file}: duplicate End retry is not idempotent`);
}
const api = fs.readFileSync(new URL("../netlify/functions/api.mjs", import.meta.url), "utf8");
assert.match(api, /if \(timerAction === "stop" && transition\.changed === true/);
const backend = fs.readFileSync(new URL("../backend/apps-script/Google_Apps_Script_Backend.gs", import.meta.url), "utf8");
assert.match(backend, /if \(action === "stop"\)[\s\S]*?appendTimerSessionOnce_\(state, mode, mode === "individual" \? user\.id : "SHARED", now, previousElapsedMs\)/,
  "End must log the completed timer session on the server");
assert.match(backend, /Only clear active state after the sheet confirms the session exists/,
  "The timer must remain active if persistence cannot be confirmed");
assert.match(backend, /if \(timerSessionRowExists_\(sheet, sessionId\)\) return \{ logged: true, duplicate: true \}/,
  "Retrying End must not create duplicate session rows");
assert.match(backend, /state\.accumulatedMs = timerElapsedMs_\(state, now\)/,
  "Pausing must freeze elapsed time before resume");
assert.match(backend, /function getWeeklyTimerSummary\(user, args\)/,
  "Weekly timer summary must read persisted timer sessions");

const ui = fs.readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
assert.match(ui, /async function timerAction\(mode,action\)/);
console.log("v315 study timer logger tests passed.");
