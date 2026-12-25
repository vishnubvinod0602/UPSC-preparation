import assert from "node:assert/strict";
import { buildGeminiModelCandidates, getGeminiBankBatchDifficultyCounts, isModelUnavailable, validateDailyPlanContext, validateGeneratedQuestions, validatePibQuestionGrounding } from "../netlify/functions/_gemini-mcq.mjs";

assert.deepEqual(buildGeminiModelCandidates("primary", ["fallback-a", "fallback-b", "fallback-c", "fallback-d"]), ["primary", "fallback-a", "fallback-b", "fallback-c"]);
assert.deepEqual(buildGeminiModelCandidates("primary", ["fallback-a", "primary", "fallback-b"]), ["primary", "fallback-a", "fallback-b"]);
assert.equal(isModelUnavailable(403, "This model is not enabled for this project"), true);
assert.equal(isModelUnavailable(403, "API key is invalid"), false);

const context = { day: 12, date: "2027-01-08", phase: "First coverage", subject: "Polity", focus: "Parliamentary system and executive accountability", count: 10 };
assert.deepEqual(validateDailyPlanContext(context), { ...context, syllabusAreas: ["Indian Polity and Governance"] });
assert.throws(() => validateDailyPlanContext({ ...context, day: 109 }), /valid day/);
assert.throws(() => validateDailyPlanContext({ ...context, date: "not-a-date" }), /valid plan date/);
assert.throws(() => validateDailyPlanContext({ ...context, count: 7 }), /batches of 10/);
const q = {
  stem: "Which statement best explains the relationship between collective responsibility and the survival of the Council of Ministers?",
  options: ["A", "B", "C", "D"],
  correctIndex: 1,
  concept: "Collective responsibility",
  conceptTag: "Parliamentary accountability",
  syllabusArea: "Indian Polity and Governance",
  difficulty: "UPSC-level",
  upscCategory: "UPSC HARD",
  explanation: "The Council of Ministers is collectively responsible to the Lok Sabha.",
  distractorMisconceptions: ["Misconception A", "Correct concept.", "Misconception C", "Misconception D"]
};
assert.equal(validateGeneratedQuestions({ questions: Array.from({length:10},(_,i)=>({...q,stem:q.stem+" Variant "+i,upscCategory:["UPSC PYQ EASY","UPSC PYQ HARD","UPSC 2027 EXPECTED LEVEL"][i%5]})) }, 10).length, 10);
assert.deepEqual(getGeminiBankBatchDifficultyCounts(0), {Hard:2,Easy:2,"UPSC-level":6});
assert.deepEqual(getGeminiBankBatchDifficultyCounts(10), {Hard:2,Easy:2,"UPSC-level":6});
assert.deepEqual(getGeminiBankBatchDifficultyCounts(20), {Hard:2,Easy:2,"UPSC-level":6});
assert.deepEqual(getGeminiBankBatchDifficultyCounts(30), {Hard:2,Easy:2,"UPSC-level":6});
const totalMix=[0,10,20,30].map(getGeminiBankBatchDifficultyCounts).reduce((a,b)=>{Object.keys(a).forEach(k=>a[k]+=b[k]);return a;},{Hard:0,Easy:0,"UPSC-level":0});
assert.deepEqual(totalMix,{Hard:8,Easy:8,"UPSC-level":24});
const mixedQuestions=[...Array.from({length:2},(_,i)=>({...q,stem:q.stem+" Hard "+i,difficulty:"Hard",upscCategory:"Not applicable"})),...Array.from({length:2},(_,i)=>({...q,stem:q.stem+" Easy "+i,difficulty:"Easy",upscCategory:"Not applicable"})),...["UPSC PYQ EASY","UPSC PYQ EASY","UPSC PYQ HARD","UPSC PYQ HARD","UPSC 2027 EXPECTED LEVEL","UPSC 2027 EXPECTED LEVEL"].map((category,i)=>({...q,stem:q.stem+" UPSC "+i,difficulty:"UPSC-level",upscCategory:category}))];
assert.equal(validateGeneratedQuestions({questions:mixedQuestions},10,{Hard:2,Easy:2,"UPSC-level":6}).length,10);
assert.throws(()=>validateGeneratedQuestions({questions:mixedQuestions},10,{Hard:3,Easy:1,"UPSC-level":6}),/difficulty distribution mismatch/);
assert.throws(()=>validateGeneratedQuestions({questions:mixedQuestions.slice(0,9).concat({...q,difficulty:"UPSC-level",upscCategory:"UPSC PYQ EASY"})},10,{Hard:2,Easy:2,"UPSC-level":6}),/UPSC subtype distribution mismatch/);
assert.throws(()=>getGeminiBankBatchDifficultyCounts(5),/four validated batches/);
assert.throws(() => validateGeneratedQuestions({ questions: [q] }, 10), /requested number/);
assert.throws(() => validateGeneratedQuestions({ questions: [{ ...q, options: ["A", "A", "C", "D"] }] }, 1), /malformed/);
assert.throws(() => validateGeneratedQuestions({ questions: [{ ...q }, { ...q, stem: q.stem.toUpperCase() }] }, 2), /Duplicate question stem/);
console.log("Gemini daily concept MCQ validation tests passed.");

// Shared pool and per-student non-repeat claims are authoritative in Apps Script, not browser storage.
import { readFile } from "node:fs/promises";
const apiSource = await readFile(new URL("../netlify/functions/api.mjs", import.meta.url), "utf8");
const appsScriptSource = await readFile(new URL("../backend/apps-script/Google_Apps_Script_Backend.gs", import.meta.url), "utf8");
const htmlSource = await readFile(new URL("../public/index.html", import.meta.url), "utf8");
assert.match(apiSource, /appsScript\("readDailyMcqBatch"/);
assert.match(htmlSource, /window\.generateDailyConceptMcqs=generateDailyConceptMcqs/);
assert.match(htmlSource, /Explicit Daily MCQ button binding/);
assert.doesNotMatch(htmlSource, /id="generateDailyMcqButton" type="button" onclick="generateDailyConceptMcqs\(\)"/);
const mcqHandlerStart = htmlSource.indexOf("async function generateDailyConceptMcqs()");
const mcqHandlerEnd = htmlSource.indexOf("async function loadMoreDailyMcqBatch", mcqHandlerStart);
const mcqHandler = htmlSource.slice(mcqHandlerStart, mcqHandlerEnd);
assert.ok(mcqHandler.indexOf("try {") < mcqHandler.indexOf("getDailyMcqPlanDay()"), "Daily MCQ plan lookup must be inside the visible error-handling path.");
assert.match(mcqHandler, /Daily MCQ button action failed/);

assert.doesNotMatch(apiSource, /model:\s*generated\.model/, 'API response must not disclose the selected fallback model.');
const geminiSource = await readFile(new URL("../netlify/functions/_gemini-mcq.mjs", import.meta.url), "utf8");
assert.match(geminiSource, /candidate\(s\) were attempted/);
assert.doesNotMatch(geminiSource, /failures\.map\(x=>`\$\{x\.model\}/, 'Aggregated errors must not disclose configured fallback model identifiers.');
assert.match(geminiSource, /isTemporaryGeminiFailure/);
assert.match(geminiSource, /MODEL_ATTEMPTS = 1/);
assert.match(geminiSource, /MODEL_DEFAULT = "gemini-3\.8-flash"/);
assert.match(geminiSource, /DEFAULT_FALLBACK_MODELS.*gemini-3\.6-flash.*gemini-3\.5-flash.*gemini-3\.5-flash-lite/);
assert.match(geminiSource, /GENERATION_BUDGET_MS = 26000/);
assert.match(geminiSource, /REQUEST_TIMEOUT_MS = 16000/);
assert.match(geminiSource, /slice\(0, 4\)/);
assert.match(geminiSource, /up to three independently configured fallbacks/);
assert.doesNotMatch(geminiSource, /AbortSignal\.timeout\(35000\)/);
assert.match(geminiSource, /No configured Gemini model candidate was available within/);
assert.match(apiSource, /action === "getDailyConceptMcqQuota"/);
assert.match(appsScriptSource, /function claimGeminiMcqBatch_\(user,args\)/);
assert.match(appsScriptSource, /geminiExpectedBatchMix_/);
const claimFnStart = appsScriptSource.indexOf('function claimGeminiMcqBatch_(user,args)');
const claimFnEnd = appsScriptSource.indexOf('// Durable scheduler checkpoint', claimFnStart);
const claimFn = appsScriptSource.slice(claimFnStart, claimFnEnd);
assert.match(claimFn, /return readDailyMcqBatch_\(user,args\)/, 'Legacy claim action must share the validated five-category delivery path.');
assert.match(appsScriptSource, /function geminiMcqRowsAreComplete_\(rows\)/);
assert.match(appsScriptSource, /GEMINI_MCQ_BANK_REGISTRY/);
assert.match(appsScriptSource, /function geminiMcqUpsertRegistry_/);
assert.match(appsScriptSource, /function geminiMcqActivePoolKeyForContext_/);
assert.match(appsScriptSource, /registryLast<=1&&completeKeys.length===1/);
assert.match(appsScriptSource, /legacyRecovered:legacy===true/);
assert.doesNotMatch(appsScriptSource.slice(appsScriptSource.indexOf("function readDailyMcqBatch_"), appsScriptSource.indexOf("function resetDailyMcqProgress_")), /complete.length===1/);
assert.match(appsScriptSource, /date_day_mapping_missing/);
assert.match(appsScriptSource, /saved MCQ claim contains invalid or duplicate indexes/);
assert.match(appsScriptSource, /background scheduler asks for the exact revision it is preparing/);
assert.match(appsScriptSource, /function geminiMcqActivePoolKeyForContext_\(ctx\)/);
assert.match(appsScriptSource, /matching\.forEach\(x=>/);
assert.doesNotMatch(appsScriptSource, /existingRows\.forEach/);
assert.match(apiSource, /const completed = Math\.max\(0, Math\.min\(40, Number\(batch\.completed\) \|\| 0\)\)/);
assert.doesNotMatch(apiSource.slice(apiSource.indexOf('if (batch.exhausted === true)'), apiSource.indexOf('if (batch.ready !== true')), /completed:40/);
assert.match(apiSource, /batch\.exhausted === true/);
assert.match(htmlSource, /result\.exhausted===true/);
assert.match(appsScriptSource.slice(appsScriptSource.indexOf("function readDailyMcqBatch_"), appsScriptSource.indexOf("function resetDailyMcqProgress_")), /studentClaims\.length%4/);
assert.match(appsScriptSource.slice(appsScriptSource.indexOf("function readDailyMcqBatch_"), appsScriptSource.indexOf("function resetDailyMcqProgress_")), /reusable:true/);
assert.match(htmlSource, /Want more questions\? · Load next 10 from the 40-question bank/);
assert.doesNotMatch(htmlSource.slice(htmlSource.indexOf('async function loadMoreDailyMcqBatch'), htmlSource.indexOf('function dailyMcqQuestionStem')), /s\.remaining<=0/);
assert.match(appsScriptSource, /Hard:2,Easy:2,"UPSC-level":6/);
assert.match(appsScriptSource, /UPSC PYQ EASY/);
assert.doesNotMatch(appsScriptSource, /if\(rows\.length!==40\|\|bankMix\.Hard!==10/);
assert.match(appsScriptSource, /globalUse.set\(index,\(globalUse.get\(index\)\|\|0\)\+1\)/);
assert.match(appsScriptSource, /groups.keys\(\)\)\.sort\(\(a,b\)=>a-b\)/);
assert.match(appsScriptSource, /globalUse\.set\(index,\(globalUse\.get\(index\)\|\|0\)\+1\)/);
assert.match(appsScriptSource, /groups.keys\(\)\)\.sort\(\(a,b\)=>a-b\)/);
assert.match(appsScriptSource, /GEMINI_MCQ_CLAIMS/);
assert.match(appsScriptSource, /setDifficultyCounts/);
const deliveryStart = appsScriptSource.indexOf('function readDailyMcqBatch_(user,args)');
const deliveryEnd = appsScriptSource.indexOf('function resetDailyMcqProgress_', deliveryStart);
const deliverySource = appsScriptSource.slice(deliveryStart, deliveryEnd);
assert.match(deliverySource, /categoryTargets=\{\"Easy\":2,\"Hard\":2,\"UPSC PYQ EASY\":2,\"UPSC PYQ HARD\":2,\"UPSC 2027 EXPECTED LEVEL\":2\}/);
assert.match(deliverySource, /setCategoryCounts:deliveredCategories/);
assert.match(deliverySource, /deliveredMix\.Easy!==2\|\|deliveredMix\.Hard!==2/);
assert.match(deliverySource, /bankStats\.complete/);
assert.match(htmlSource, /Every 10-question set contains exactly 2 Easy, 2 Hard, 2 newly authored UPSC PYQ-style Easy, 2 newly authored UPSC PYQ-style Hard and 2 UPSC 2027 Expected Level/);
assert.match(htmlSource, /id=\"dailyMcqDate\" type=\"date\"/);
assert.match(htmlSource, /choose today or a previous plan day/i);
assert.match(htmlSource, /function clearDailyMcqVisibleBankForDateChange/);
assert.match(htmlSource, /input\.min=plan\[0\]\.date;input\.max=plan\[plan\.length-1\]\.date/);
assert.match(htmlSource, /setCategoryCounts/);
assert.doesNotMatch(htmlSource, /first three sets contain 5 UPSC-level/);
assert.match(apiSource, /setCategoryCounts:batch\.setCategoryCounts/);
assert.match(apiSource, /UPSC 2027 Expected Level/);
assert.match(appsScriptSource, /questions.length!==10/);
assert.match(appsScriptSource, /expectedExisting!==existing/);
assert.match(appsScriptSource, /used\.has\(Number\(row\[1\]\)\)/);
assert.match(appsScriptSource, /PropertiesService\.getScriptProperties\(\)/);
assert.match(appsScriptSource, /LockService\.getScriptLock\(\)/);
assert.match(appsScriptSource, /"Asia\/Kolkata","yyyy-MM-dd"/);
assert.match(htmlSource, /id="dailyMcqQuota"/);
assert.match(htmlSource, /data-tab="mcq"/);
assert.match(htmlSource, /id="tab-mcq"/);
assert.match(htmlSource, /40-question shared bank/i);
const planStart = htmlSource.indexOf('id="tab-plan108"');
const planEnd = htmlSource.indexOf('</section>', planStart);
const mcqStart = htmlSource.indexOf('id="tab-mcq"');
assert.ok(mcqStart > planEnd, 'MCQ must be a separate tab after the study plan.');
assert.ok(htmlSource.indexOf('id="dailyConceptMcqCard"') > mcqStart);
assert.match(htmlSource, /Want more questions/);
const schedulerSource = await readFile(new URL("../netlify/functions/gemini-daily-mcq-scheduler.mjs", import.meta.url), "utf8");
assert.match(schedulerSource, /newly authored UPSC PYQ-style Easy/);
assert.match(schedulerSource, /newly authored UPSC PYQ-style Hard/);
assert.match(schedulerSource, /UPSC 2027 expected-level/);

assert.match(schedulerSource, /GEMINI_MODEL\|\|"gemini-3\.8-flash"/);
assert.match(schedulerSource, /stale_batch_discarded/);
const netlifyConfig = await readFile(new URL("../netlify.toml", import.meta.url), "utf8");
assert.match(schedulerSource, /Asia\/Kolkata/);
assert.match(schedulerSource, /TARGET_COUNT = 40/);
assert.match(schedulerSource, /BATCH_SIZE = 10/);
assert.match(schedulerSource, /generateDailyConceptMcqs\(/);
assert.match(schedulerSource, /getGeminiBankBatchDifficultyCounts/);
assert.match(schedulerSource, /UPSC DAILY QUESTION BANK UPDATE COMPLETE/);
assert.match(schedulerSource, /mixValid/);
assert.match(schedulerSource, /UPSC DAILY QUESTION BANK UPDATE COMPLETE/);
assert.match(geminiSource, /UPSC CSE Prelims question style and is calibrated for the 2027 examination/);
assert.match(geminiSource, /difficulty: \{ type: "STRING", enum: \["Hard", "Easy", "UPSC-level"\] \}/);
assert.match(geminiSource, /upscCategory/);
assert.match(htmlSource, /upscCategory/);
assert.match(schedulerSource, /saveGeminiMcqPool/);
assert.match(schedulerSource, /sendReadyNotification\(planDate,plan,count,mix\)/);
assert.doesNotMatch(schedulerSource, /sendSetOneAvailableNotification|gemini_mcq_set1_ready_|student_set_ready/);
assert.match(schedulerSource, /first availability notice/);
assert.match(schedulerSource, /getNextTelegramDailyPlan/);
assert.match(schedulerSource, /planSelection="upcoming"/);
assert.match(schedulerSource, /const planDate=String\(plan\.date\|\|date\)/);
assert.match(appsScriptSource, /function getNextTelegramDailyPlan_\(args\)/);
assert.match(appsScriptSource, /action==="getNextTelegramDailyPlan"/);
assert.match(appsScriptSource, /p\.date>afterDate/);
assert.match(schedulerSource, /Gemini generation, validation and database update are complete/);
assert.match(schedulerSource, /Difficulty distribution/);
assert.match(schedulerSource, /markNotificationSent/);
assert.match(schedulerSource, /TELEGRAM_NOTIFY_BOT_TOKEN/);
assert.match(schedulerSource, /TELEGRAM_LOGIN_BOT_TOKEN/);
assert.match(schedulerSource, /TELEGRAM_DIAGNOSTIC_CHAT_ID/);
assert.doesNotMatch(schedulerSource, /\b\d{8,14}\b/);
assert.match(schedulerSource, /diagnostic:true/);
assert.match(schedulerSource, /will retry/);
assert.match(schedulerSource, /sendErrorNotification/);
assert.match(schedulerSource, /BACKGROUND MCQ ERROR/);
assert.match(schedulerSource, /REDACTED SECRET/);
assert.match(netlifyConfig, /\[functions\."gemini-daily-mcq-scheduler"\]/);
assert.match(apiSource, /action === "getDailyConceptMcqBatch"/);
const studentDeliveryStart = apiSource.indexOf('if (action === "getDailyConceptMcqBatch")');
const studentDeliveryEnd = apiSource.indexOf('if (action === "googleCalendarStatus")', studentDeliveryStart);
const studentDelivery = apiSource.slice(studentDeliveryStart, studentDeliveryEnd);
assert.doesNotMatch(studentDelivery, /gemini-mcq-prepare-background/);
assert.doesNotMatch(studentDelivery, /generationTriggered/);
assert.match(studentDelivery, /Student delivery did not trigger generation/);
assert.doesNotMatch(apiSource.slice(studentDeliveryStart, studentDeliveryEnd), /generateDailyConceptMcqs\(|gemini-mcq-prepare-background|claimGeminiMcqBatch/);
assert.match(appsScriptSource, /function readDailyMcqBatch_\(user,args\)/);
assert.match(appsScriptSource, /source:"GEMINI_MCQ_POOL"/);
assert.match(apiSource, /"getDailyConceptMcqBatch","generateDailyConceptMcqBatch","getDailyConceptMcqQuota"/);
assert.match(htmlSource, /complete 40-question bank.*available to students only after all 40 questions pass validation and the bank is activated/i);
assert.match(htmlSource, /Want more questions\\?/);
assert.match(htmlSource, /s\.loadingMore\|\|/);
assert.match(htmlSource, /function submitDailyMcqBatch\(\)/);
assert.match(htmlSource, /s\.submitted\)return/);
assert.match(htmlSource, /answers\.some\(a=>a===null\)/);
assert.match(htmlSource, /dailyMcqWantMoreButton/);
assert.match(htmlSource, /private Error Lab/);
assert.match(htmlSource, /function loadGeminiAdminLogs/);
assert.match(htmlSource, /getGeminiMcqLogs/);
assert.ok(appsScriptSource.includes("function getGeminiMcqLogs_(user,args)") && appsScriptSource.includes("requireAdmin_(user);"));
assert.match(appsScriptSource, /GEMINI_MCQ_LOGS/);
assert.match(schedulerSource, /appendGeminiMcqLog/);
assert.match(apiSource, /appendGeminiMcqLog/);
// Admin-only reset must remove only the selected student's claims for one bank.
assert.match(htmlSource, /adminDailyMcqResetCard/);
assert.match(htmlSource, /function resetAdminDailyMcqProgress\(\)/);
assert.match(htmlSource, /gas\('resetDailyMcqProgress'/);
assert.match(apiSource, /action === "resetDailyMcqProgress"/);
assert.match(apiSource, /const admin = await requireAdmin\(event\)/);
assert.match(appsScriptSource, /function resetDailyMcqProgress_\(user,args\)/);
assert.match(appsScriptSource, /requireAdmin_\(user\)/);
assert.match(appsScriptSource, /String\(row\[0\]\)===studentId&&String\(row\[1\]\)===key/);
assert.match(appsScriptSource, /claims\.deleteRow\(row\)/);
console.log("Gemini shared question bank, anytime student batches, admin logs, midnight scheduler, retries, Telegram completion and error alerts checks passed.");

// A new bank identity is created each IST date, even if the planner date is unchanged.
assert.match(appsScriptSource, /difficulty-bank-v4.*revisionDate/);
assert.match(appsScriptSource, /const categoryActual=\{"UPSC PYQ EASY":0,"UPSC PYQ HARD":0,"UPSC 2027 EXPECTED LEVEL":0\}/);
assert.match(appsScriptSource, /if\(categoryActual\[k\]!==2\)/);
assert.match(appsScriptSource, /counts\.Hard===8&&counts\.Easy===8&&counts\["UPSC-level"\]===24&&categoryComplete/);

assert.match(apiSource, /revisionDate:currentIndiaIsoDate\(\)/);

// Daily revision handover: students keep using the last complete bank until a new 40-question bank is activated.
assert.match(appsScriptSource, /GEMINI_MCQ_BANK_REGISTRY/);
assert.match(appsScriptSource, /BankId.*PoolKey.*PlanDate.*Day/);
assert.match(appsScriptSource, /function activateGeminiMcqPool_\(args\)/);
assert.match(appsScriptSource, /stats\.complete/);
assert.match(apiSource, /appsScript\("readDailyMcqBatch"/);
assert.match(schedulerSource, /activateGeminiMcqPool/);
assert.match(schedulerSource, /bank_activation/);

// Regression: interrupted staging batches are trimmed back to the last complete
// 10-question boundary before resolving the next expected batch mix.
assert.match(appsScriptSource, /if\(existing%10!==0\)/);
assert.match(appsScriptSource, /const keepCount=Math\.floor\(existing\/10\)\*10/);
assert.match(appsScriptSource, /recovered:true/);
assert.match(appsScriptSource, /const indexes=matching\.map\(x=>Number\(x\.row\[1\]\)\)\.sort/);

// Daily MCQ submissions are saved as independent readiness evidence; incomplete batches are excluded.
assert.match(htmlSource, /trackerKind:'dailyMcqBatch'/);
assert.match(htmlSource, /questionAttempts=session\.questions\.map/);
assert.match(htmlSource, /selectedAnswer:String\(q\.options/);
assert.match(htmlSource, /correctAnswer:String\(q\.options/);
assert.match(htmlSource, /function renderDailyMcqAttemptHistory\(\)/);
assert.match(htmlSource, /My saved Daily MCQ attempt history/);
assert.match(htmlSource, /question-by-question history/);
assert.match(htmlSource, /source:'gemini-daily-mcq'/);
assert.match(htmlSource, /bankId:String\(session\.bankId\|\|''\)/);
assert.match(apiSource, /bankId:String\(batch\.bankId\|\|''\)/);

// Each PIB-mode question must have grounding support overlapping its own JSON
// object and tied to the exact official PIB URL it cites.
const pibUrl = "https://www.pib.gov.in/PressReleasePage.aspx?PRID=900001";
const pibQuestions = Array.from({length:10},(_,i)=>({...mixedQuestions[i],sourceTitle:"PIB release",sourceDate:"2026-12-15",sourceUrl:pibUrl}));
const groundedOutput = JSON.stringify({questions:pibQuestions});
const qStart = groundedOutput.indexOf('"questions":[') + '"questions":['.length;
let cursor = qStart;
const supports = [];
for (const question of pibQuestions) {
  const marker = JSON.stringify(question.stem);
  const stemAt = groundedOutput.indexOf(marker, cursor);
  const objectStart = groundedOutput.lastIndexOf('{', stemAt);
  let depth = 0, inString = false, escaped = false, objectEnd = -1;
  for (let i=objectStart;i<groundedOutput.length;i++) {
    const ch=groundedOutput[i];
    if(inString){if(escaped)escaped=false;else if(ch==='\\')escaped=true;else if(ch==='"')inString=false;continue;}
    if(ch==='"'){inString=true;continue;} if(ch==='{')depth++; else if(ch==='}'&&--depth===0){objectEnd=i+1;break;}
  }
  supports.push({segment:{startIndex:objectStart,endIndex:objectEnd},groundingChunkIndices:[0]}); cursor=objectEnd;
}
assert.equal(validatePibQuestionGrounding(groundedOutput,pibQuestions,{groundingChunks:[{web:{uri:pibUrl,title:"PIB release"}}],groundingSupports:supports}),true);
assert.throws(()=>validatePibQuestionGrounding(groundedOutput,pibQuestions,{groundingChunks:[{web:{uri:"https://example.com/not-pib",title:"Other"}}],groundingSupports:supports}),/does not cite a PIB source/);
assert.throws(()=>validatePibQuestionGrounding(groundedOutput,pibQuestions,{groundingChunks:[{web:{uri:pibUrl,title:"PIB release"}}],groundingSupports:[]}),/no Gemini grounding support/);
