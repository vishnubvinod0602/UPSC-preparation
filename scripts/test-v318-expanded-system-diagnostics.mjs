import fs from "node:fs";
import assert from "node:assert/strict";

const ui = fs.readFileSync("public/index.html", "utf8");
const api = fs.readFileSync("netlify/functions/api.mjs", "utf8");

assert.match(ui, /function runSystemDiagnostics\(\)/);
assert.match(ui, /copySystemDiagnostics/);
assert.match(ui, /Gemini live credential and quota test/);
assert.match(ui, /Checklist read · previous day/);
assert.match(ui, /getWeeklyTimerSummary',\{weekStart,weekEnd\}/);
assert.match(ui, /getTelegramChecklistHistory',recentFrom,now/);
assert.match(ui, /storageDiagnostics/);
assert.match(ui, /googleCalendarDiagnostics/);
assert.match(ui, /schemaVersion:2/);
assert.match(ui, /healthy.*warning.*failed/s);

assert.match(api, /action === "diagnoseGeminiAccounts"/);
assert.match(api, /await requireAdmin\(event\)/);
assert.match(api, /getGeminiApiKeyEntries\(\)/);
assert.match(api, /x-goog-api-key/);
assert.match(api, /maxOutputTokens: 128/);
assert.match(api, /Promise\.all\(accounts\.map/);
assert.match(api, /latencyMs/);
assert.doesNotMatch(api.slice(api.indexOf('if (action === "diagnoseGeminiAccounts")'), api.indexOf('if (action === "auditCsePrelimsStoredContent")')), /return json\(200,\s*\{[^}]*key:\s*account\.key/s);

console.log("v318 expanded diagnostics, admin-only per-account Gemini probes, report export and read-only timer/checklist checks passed.");

assert.match(ui, /const response=await gas\('googleCalendarDiagnostics'\)/);
assert.match(ui, /response\.calendarDiagnostics/);
assert.match(ui, /Shared calendar inaccessible/);
assert.match(ui, /Notification delivery is not fully configured/);
assert.match(api, /payload = await response\.json\(\)\.catch\(error => \{ if \(error\?\.name === "AbortError"\) throw error;/);
