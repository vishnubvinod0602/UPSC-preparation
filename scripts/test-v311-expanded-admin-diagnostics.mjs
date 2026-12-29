import fs from "node:fs";
import assert from "node:assert/strict";
const html=fs.readFileSync("public/index.html","utf8");
const fn=html.slice(html.indexOf("async function runSystemDiagnostics()"),html.indexOf("\nasync function loadAdminSettings()"));
for(const name of ["getAdminOperationsOverview","storageDiagnostics","googleCalendarDiagnostics","getGeminiMcqLogs","getDailyConceptMcqQuota","getPyqRepositoryStatus","getPyqMockHistory","getWeeklyReports","getWeeklyTimerSummary","getTelegramChecklistHistory","listPasskeys"]) assert.ok(fn.includes(name),`missing diagnostic ${name}`);
assert.ok(fn.includes("Read-only checks do not create, edit or delete study records"));
assert.ok(!fn.includes("getDailyCurrentAffairsBatch"),"diagnostics must not claim/consume CA questions");
console.log("v311 expanded admin diagnostics tests passed");
