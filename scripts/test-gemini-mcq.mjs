import assert from "node:assert/strict";
import { buildGeminiModelCandidates, isModelUnavailable, validateDailyPlanContext, validateGeneratedQuestions } from "../netlify/functions/_gemini-mcq.mjs";

assert.deepEqual(buildGeminiModelCandidates("primary", ["fallback-a", "fallback-b", "fallback-c", "fallback-d"]), ["primary", "fallback-a", "fallback-b", "fallback-c"]);
assert.deepEqual(buildGeminiModelCandidates("primary", ["fallback-a", "primary", "fallback-b"]), ["primary", "fallback-a", "fallback-b"]);
assert.equal(isModelUnavailable(403, "This model is not enabled for this project"), true);
assert.equal(isModelUnavailable(403, "API key is invalid"), false);

const context = { day: 12, date: "2027-01-08", phase: "First coverage", subject: "Polity", focus: "Parliamentary system and executive accountability", count: 5 };
assert.deepEqual(validateDailyPlanContext(context), context);
assert.throws(() => validateDailyPlanContext({ ...context, day: 109 }), /valid day/);
assert.throws(() => validateDailyPlanContext({ ...context, date: "not-a-date" }), /valid plan date/);
assert.throws(() => validateDailyPlanContext({ ...context, count: 7 }), /5 or 10/);
const q = {
  stem: "Which statement best explains the relationship between collective responsibility and the survival of the Council of Ministers?",
  options: ["A", "B", "C", "D"],
  correctIndex: 1,
  concept: "Collective responsibility",
  conceptTag: "Parliamentary accountability",
  explanation: "The Council of Ministers is collectively responsible to the Lok Sabha.",
  distractorMisconceptions: ["Misconception A", "Correct concept.", "Misconception C", "Misconception D"]
};
assert.equal(validateGeneratedQuestions({ questions: [q, q, q, q, q] }, 5).length, 5);
assert.throws(() => validateGeneratedQuestions({ questions: [q] }, 5), /requested number/);
assert.throws(() => validateGeneratedQuestions({ questions: [{ ...q, options: ["A", "A", "C", "D"] }] }, 1), /malformed/);
console.log("Gemini daily concept MCQ validation tests passed.");

// Per-student quota implementation is authoritative in Apps Script, not browser storage.
import { readFile } from "node:fs/promises";
const apiSource = await readFile(new URL("../netlify/functions/api.mjs", import.meta.url), "utf8");
const appsScriptSource = await readFile(new URL("../backend/apps-script/Google_Apps_Script_Backend.gs", import.meta.url), "utf8");
const htmlSource = await readFile(new URL("../public/index.html", import.meta.url), "utf8");
assert.match(apiSource, /appsScript\("reserveGeminiMcqQuota"/);
assert.match(apiSource, /appsScript\("releaseGeminiMcqQuota"/);
assert.match(apiSource, /appsScript\("commitGeminiMcqQuota"/);
assert.match(apiSource, /GEMINI_FALLBACK_MODELS/);
assert.doesNotMatch(apiSource, /model:\s*generated\.model/, 'API response must not disclose the selected fallback model.');
const geminiSource = await readFile(new URL("../netlify/functions/_gemini-mcq.mjs", import.meta.url), "utf8");
assert.match(geminiSource, /candidate\(s\) were attempted/);
assert.doesNotMatch(geminiSource, /failures\.map\(x=>`\$\{x\.model\}/, 'Aggregated errors must not disclose configured fallback model identifiers.');
assert.match(geminiSource, /isTemporaryGeminiFailure/);
assert.match(geminiSource, /MODEL_ATTEMPTS = 1/);
assert.match(geminiSource, /GENERATION_BUDGET_MS = 22000/);
assert.match(geminiSource, /REQUEST_TIMEOUT_MS = 4500/);
assert.match(geminiSource, /slice\(0, 4\)/);
assert.match(geminiSource, /up to three independently configured fallbacks/);
assert.doesNotMatch(geminiSource, /AbortSignal\.timeout\(35000\)/);
assert.match(geminiSource, /No configured Gemini model candidate was available within/);
assert.match(apiSource, /action === "getDailyConceptMcqQuota"/);
assert.match(appsScriptSource, /function reserveGeminiMcqQuota_\(user\)/);
assert.match(appsScriptSource, /function commitGeminiMcqQuota_\(user,reservationId,date\)/);
assert.match(appsScriptSource, /state\.pending\[id\]/);
assert.match(appsScriptSource, /now-Number\(state\.pending\[id\]\)>90000/);
assert.match(apiSource, /reservation\.reservationId/);
assert.match(appsScriptSource, /PropertiesService\.getScriptProperties\(\)/);
assert.match(appsScriptSource, /LockService\.getScriptLock\(\)/);
assert.match(appsScriptSource, /"Asia\/Kolkata","yyyy-MM-dd"/);
assert.match(htmlSource, /id="dailyMcqQuota"/);
assert.match(htmlSource, /data-tab="mcq"/);
assert.match(htmlSource, /id="tab-mcq"/);
assert.match(htmlSource, /daily quota has NOT been used/);
const planStart = htmlSource.indexOf('id="tab-plan108"');
const planEnd = htmlSource.indexOf('</section>', planStart);
const mcqStart = htmlSource.indexOf('id="tab-mcq"');
assert.ok(mcqStart > planEnd, 'MCQ must be a separate tab after the study plan.');
assert.ok(htmlSource.indexOf('id="dailyConceptMcqCard"') > mcqStart);
assert.match(htmlSource, /Gemini generations today:/);
console.log("Gemini per-student daily quota regression checks passed.");
