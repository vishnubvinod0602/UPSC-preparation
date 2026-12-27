import { getGeminiApiKeys, withGeminiApiKey } from "./_gemini-api-keys.mjs";
import { adapt } from "./_compat.mjs";
import { generateDailyConceptMcqs, getGeminiBankBatchDifficultyCounts, DEFAULT_FALLBACK_MODELS } from "./_gemini-mcq.mjs";
import { getAppsScriptConfig, getAppsScriptSecret } from "./_apps-script-config.mjs";
import { fetchPibCurrentAffairs, currentAffairsCoverageForGenerationDate } from "./_pib-current-affairs.mjs";
import { isCsatPlannerDay } from "./_planner-routing.mjs";

// Canonical planner-context builder shared by both scheduled generators.
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const FALLBACK_SUBJECT = "Current Affairs";
const FALLBACK_FOCUS = "UPSC-relevant Current Affairs developments from official PIB releases; connect current developments to relevant GS concepts.";
function buildSharedMcqContext(plan, isoDate) {
  const date = String(isoDate || "").trim();
  const parsedDate = new Date(`${date}T00:00:00Z`);
  if (!ISO_DATE_RE.test(date) || !Number.isFinite(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date) {
    throw new Error("MCQ scheduler supplied an invalid India-date context.");
  }
  const rawDay = Number(plan?.day);
  const hasPlannerDay = Number.isInteger(rawDay) && rawDay >= 1 && rawDay <= 108
    && String(plan?.date || "").trim() === date
    && !!String(plan?.subject || "").trim() && !!String(plan?.focus || "").trim();
  return {
    date, revisionDate: date, day: hasPlannerDay ? rawDay : 0,
    phase: String(hasPlannerDay ? plan.phase || "" : "Daily Current Affairs").trim(),
    subject: hasPlannerDay ? String(plan.subject).trim() : FALLBACK_SUBJECT,
    focus: hasPlannerDay ? String(plan.focus).trim() : FALLBACK_FOCUS
  };
}

const SYSTEM_USER = { id:"0", name:"UPSC Daily MCQ Scheduler", username:"scheduler", isAdmin:false };
const TARGET_COUNT = 40;
const RETRY_DELAY_MS = 5 * 60 * 1000;
const QUOTA_RETRY_DELAY_MS = 6 * 60 * 60 * 1000;
function retryDelayFor(error){const message=String(error?.message||error||"");return error?.quota===true||Number(error?.status)===429||/quota|rate.?limit|billing/i.test(message)?QUOTA_RETRY_DELAY_MS:RETRY_DELAY_MS;}
// Apps Script can occasionally take longer during Google cold starts or transient
// Sheets/Properties latency. The previous 9-second client abort was too aggressive
// for this scheduled (non-interactive) task. Keep the request bounded, but allow 20s.
const APPS_SCRIPT_TIMEOUT_MS = 20 * 1000;

async function appsScript(action,args=[]){
  const {url}=getAppsScriptConfig(),secret=getAppsScriptSecret();
  const response=await fetch(url,{method:"POST",redirect:"follow",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({secret,action,args,user:SYSTEM_USER}),signal:AbortSignal.timeout(APPS_SCRIPT_TIMEOUT_MS)});
  const result=await response.json().catch(()=>({}));
  if(!response.ok||result.ok!==true)throw new Error(result.error||`Apps Script ${action} failed (HTTP ${response.status}).`);
  return result;
}
function indiaParts(date=new Date()){
  const parts=new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(date);
  return Object.fromEntries(parts.map(x=>[x.type,x.value]));
}
function jsonResult(statusCode,body){return {statusCode,headers:{"Content-Type":"application/json","Cache-Control":"no-store"},body:JSON.stringify(body)};}
async function logGeminiEvent(entry){
  try{await appsScript("appendGeminiMcqLog",[entry]);}
  catch(error){console.warn("[gemini-daily-mcq-scheduler] could not persist admin log entry.",String(error?.message||"").slice(0,180));}
}
function safeTelegramError(value){
  return String(value||"Unknown error")
    .replace(/(?:AIza[0-9A-Za-z_-]{20,}|Bearer\s+\S+|bot\d+:[A-Za-z0-9_-]+)/gi,"[REDACTED SECRET]")
    .replace(/(api[_-]?key|token|secret|password)\s*[:=]\s*[^\s,;]+/gi,"$1=[REDACTED]")
    .replace(/gemini-[a-z0-9.-]+/ig,"[configured model]")
    .replace(/[\r\n\t]+/g," ")
    .slice(0,900);
}
async function sendTelegramMessage(text, { diagnostic = false } = {}){
  // Diagnostic alerts use the existing login bot and the administrator's private chat.
  // Completion notices continue to use the existing notification bot/group.
  const token=String((diagnostic ? process.env.TELEGRAM_LOGIN_BOT_TOKEN : process.env.TELEGRAM_NOTIFY_BOT_TOKEN) || "").trim();
  const chat=String((diagnostic ? process.env.TELEGRAM_DIAGNOSTIC_CHAT_ID : process.env.TELEGRAM_GROUP_CHAT_ID) || "").trim();
  if(!token||!chat)throw new Error(diagnostic
    ? "Private diagnostic chat is not configured: TELEGRAM_LOGIN_BOT_TOKEN / TELEGRAM_DIAGNOSTIC_CHAT_ID."
    : "Telegram group notification is not configured (TELEGRAM_NOTIFY_BOT_TOKEN / TELEGRAM_GROUP_CHAT_ID).");
  const response=await fetch(`https://api.telegram.org/bot${token}/sendMessage`,{
    method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({chat_id:chat,text,disable_web_page_preview:true}),
    signal:AbortSignal.timeout(10000)
  });
  const result=await response.json().catch(()=>({}));
  if(!response.ok||result.ok!==true)throw new Error(result.description||`Telegram sendMessage failed (HTTP ${response.status}).`);
  return {messageId:result.result?.message_id||null};
}
async function sendErrorNotification({date,stage,error,bankCount,willRetry=true}){
  const text=[
    "🚨 UPSC STUDY WEBSITE · BACKGROUND MCQ ERROR",
    `Date: ${date}`,
    `Stage: ${safeTelegramError(stage)}`,
    `Questions currently saved: ${Number.isFinite(Number(bankCount))?Number(bankCount):"unknown"}/${TARGET_COUNT}`,
    `Retry: ${willRetry?"scheduled / will be retried":"not confirmed"}`,
    "",
    `Error: ${safeTelegramError(error?.message||error)}`
  ].join("\n");
  return sendTelegramMessage(text,{diagnostic:true});
}
async function sendReadyNotification(date,plan,bankCount=TARGET_COUNT,mix={}){
  const text=[
    "✅ UPSC DAILY QUESTION BANK UPDATE COMPLETE",
    "",
    `Date: ${date}`,
    `${Number(plan.day)>0?`Day ${plan.day}`:"Unplanned day"}: ${plan.subject}`,
    `Topic: ${plan.focus}`,
    "",
    `Verified questions saved: ${bankCount}/${TARGET_COUNT}`,
    `Difficulty distribution / bank mix: 8 Easy · 8 Hard · 8 newly authored UPSC PYQ-style Easy · 8 newly authored UPSC PYQ-style Hard · 8 UPSC 2027 expected-level`,
    "",
    "Gemini generation, validation and database update are complete.",
    "Gemini generated and validated all 40 questions in one request. Students can practise in four sets of 10."
  ].join("\n");
  return sendTelegramMessage(text);
}
export async function runGeminiDailyMcqScheduler(){
  const now=new Date(),parts=indiaParts(now),date=`${parts.year}-${parts.month}-${parts.day}`;
  let checkpoint;
  let stage="load scheduler checkpoint";
  let bankCount="unknown";
  try{
    checkpoint=(await appsScript("getGeminiMcqSchedulerState",[date])).state||{};
    // Netlify cron is UTC and runs every five minutes. Asia/Kolkata is UTC+05:30,
    // so the 18:30 UTC tick is 00:00 IST. The IST date is the daily generation
    // key: a new date gets a fresh checkpoint and a fresh revisionDate bank.
    // If midnight's tick is missed during an outage, the next tick catches up.
    if(!checkpoint.startedAt){
      checkpoint=(await appsScript("saveGeminiMcqSchedulerState",[date,{...checkpoint,startedAt:now.getTime(),nextAttemptAt:0,attempts:0}])).state;
    }
    // A notification checkpoint is not proof that the bank still exists.
    // Always re-read the exact bank before treating a previously notified day as ready.
    if(Number(checkpoint.nextAttemptAt||0)>now.getTime()&&!checkpoint.notified)return jsonResult(200,{ok:true,pending:true,retryAt:new Date(checkpoint.nextAttemptAt).toISOString(),date});

    stage="load today's study plan";
    const todayResult=await appsScript("getTelegramDailyPlan",[date]);
    let plan=todayResult.item||null;
    // Never borrow a future planner row for today's bank. An unplanned IST date
    // gets its own PIB-grounded Current Affairs bank, keyed to today's date.
    const candidateDay=Number(plan?.day);
    const hasTodayPlan=!!(plan&&Number.isInteger(candidateDay)&&candidateDay>=1&&candidateDay<=108&&String(plan.date||"").trim()===date&&String(plan.subject||"").trim()&&String(plan.focus||"").trim());
    const planSelection=hasTodayPlan?"today":"current_affairs_fallback";
    if(!hasTodayPlan){
      plan={day:0,date,phase:"Daily Current Affairs",subject:"Current Affairs",focus:"UPSC-relevant developments from official PIB releases; connect current developments to relevant GS concepts."};
    }
    const planDate=date;
    const isCurrentAffairsFallback=!hasTodayPlan;
    const isCsatPlan=isCsatPlannerDay(plan);
    // Both banks exist on every planner date. On CSAT planner days the GS bank
    // is specifically PIB-only current affairs; on other days it follows the
    // selected GS subject and focus.
    // A separate revision date creates a fresh daily bank even when the same
    // upcoming planner row remains active for several calendar days.
    const context={...buildSharedMcqContext(plan,date),count:TARGET_COUNT};
    if (isCsatPlan) {
      stage="prepare administrator Current Affairs GS bank for CSAT planner day";
      const prepared=await appsScript("prepareCurrentAffairsDailyBank",[{date,schedulerToken:"CA_DAILY_SCHEDULER_INTERNAL"}]);
      if(prepared.ready!==true||Number(prepared.count)!==40)throw new Error("Administrator Current Affairs bank did not prepare a complete 40-question daily GS bank. Gemini fallback is disabled on CSAT days.");
      await logGeminiEvent({date,event:"current_affairs_gs_bank",status:"ready",questionsSaved:40,detail:`GS daily questions selected from administrator JSON bank ${prepared.bankId}; Gemini was not called.`});
      checkpoint=(await appsScript("saveGeminiMcqSchedulerState",[date,{...checkpoint,notified:true,nextAttemptAt:0,attempts:0}])).state;
      return jsonResult(200,{ok:true,ready:true,date,source:"ADMIN_CURRENT_AFFAIRS_JSON",count:40,bankId:prepared.bankId,geminiCalled:false});
    }
    stage="read shared question bank";
    const pool=await appsScript("getGeminiMcqPool",[context]);
    bankCount=Math.max(0,Number(pool.count)||0);
    // Student retrieval resolves only an activated, complete 40-question bank.
    // Gemini is asked for all 40 questions in one request; no partial bank is published.
    // Hard stop: once today's shared bank contains 40 questions, never call
    // Gemini again for this IST date. The next IST date uses a different pool
    // key and checkpoint, so generation automatically starts fresh at midnight.
    if(bankCount>=TARGET_COUNT){
      await logGeminiEvent({date,event:"generation_limit",status:"stopped",questionsSaved:bankCount,detail:"Today's 40-question generation limit has been reached. Gemini generation is disabled for the remainder of this IST date; the next bank starts on the next India date."});
    }
    let generatedAndSaved=false,generatedModel="",generationDurationMs=0;
    if(bankCount<TARGET_COUNT){
      const configuredFallbacks=String(process.env.GEMINI_FALLBACK_MODELS||"").split(",").map(x=>x.trim()).filter(Boolean);
      const fallbacks=[...configuredFallbacks,...DEFAULT_FALLBACK_MODELS];
      context.difficultyCounts=getGeminiBankBatchDifficultyCounts(bankCount);
      if(isCsatPlan||isCurrentAffairsFallback){
        stage="discover PIB current-affairs with Gemini Google Search grounding";
        context.currentDate=date;
        const coverage=currentAffairsCoverageForGenerationDate(date);
        context.pibCoverage=coverage;
        context.pibSources=(await withGeminiApiKey(apiKey=>fetchPibCurrentAffairs({startDate:coverage.startDate,endDate:coverage.endDate,apiKey,model:process.env.GEMINI_MODEL||"gemini-3.8-flash"}),{keys:getGeminiApiKeys(),label:"Gemini PIB grounding"})).value;
      }
      const attemptStarted=Date.now();
      stage="Gemini question generation";
      await logGeminiEvent({date,event:"generation_full_bank",status:"started",questionsSaved:bankCount,detail:`Using ${planSelection} ${hasTodayPlan?"study plan":"daily bank"} dated ${planDate}${isCsatPlan||isCurrentAffairsFallback?`; GS bank restricted to official PIB current affairs (${context.pibCoverage?.startDate||""} to ${context.pibCoverage?.endDate||""})`:"; GS bank follows today's planned subject"}. Single Gemini request target: 40 questions; Hard ${context.difficultyCounts.Hard}, Easy ${context.difficultyCounts.Easy}, UPSC-level ${context.difficultyCounts["UPSC-level"]}.`});
      try{
        const generated=(await withGeminiApiKey(apiKey=>generateDailyConceptMcqs(context,apiKey,process.env.GEMINI_MODEL||"gemini-3.8-flash",fallbacks),{keys:getGeminiApiKeys(),label:"Gemini GS question generation"})).value;
        stage="save generated questions to shared Apps Script bank";
        const saved=await appsScript("saveGeminiMcqPool",[context,generated.questions,bankCount]);
        if(saved.created!==true){
          await logGeminiEvent({date,event:"generation_full_bank",status:"stale_batch_discarded",questionsSaved:Number(saved.count)||0,detail:"The database did not create this generated batch (stale/concurrent save). It is not recorded as a successful generation; the exact bank will be independently read back and validated."});
        }else if(Number(saved.count)!==TARGET_COUNT){
          throw new Error(`Database save did not confirm exactly ${TARGET_COUNT} questions (confirmed ${Number(saved.count)||0}).`);
        }else{
          generatedAndSaved=true;
          generatedModel=generated.model||process.env.GEMINI_MODEL||"unknown";
          generationDurationMs=Date.now()-attemptStarted;
        }
      }catch(error){
        const attempts=Number(checkpoint.attempts||0)+1;
        await appsScript("saveGeminiMcqSchedulerState",[date,{...checkpoint,attempts,nextAttemptAt:Date.now()+retryDelayFor(error),lastAttemptAt:Date.now()}]);
        const safeError=safeTelegramError(error?.message||"Temporary generation failure");
        await logGeminiEvent({date,event:"generation_full_bank",status:"retry_scheduled",geminiModel:error?.model||process.env.GEMINI_MODEL||"unknown",questionsSaved:bankCount,httpStatus:(String(error?.message||"").match(/HTTP\s*(\d{3})/i)||[])[1]||"",durationMs:Date.now()-attemptStarted,detail:safeError});
        console.warn("[gemini-daily-mcq-scheduler] generation attempt failed; will retry.",safeError);
        try{await sendErrorNotification({date,stage,error:safeError,bankCount,willRetry:true});}
        catch(telegramError){console.error("[gemini-daily-mcq-scheduler] Telegram error alert failed:",safeTelegramError(telegramError?.message));}
        return jsonResult(200,{ok:true,pending:true,bankCount,attempts,retryScheduled:true,date});
      }
    }

    stage="verify saved question bank and difficulty distribution";
    const updated=await appsScript("getGeminiMcqPool",[context]);
    const count=Math.max(0,Number(updated.count)||0);
    bankCount=count;
    const mix=updated.difficultyCounts||{};
    // The student API serves only the fully activated bank. The completion
    // notification below is intentionally the first availability notice.
    const categoryCounts=updated.categoryCounts||{};
    const mixValid=Number(mix.Hard)===8&&Number(mix.Easy)===8&&Number(mix["UPSC-level"])===24
      &&Number(categoryCounts["UPSC PYQ EASY"])===8&&Number(categoryCounts["UPSC PYQ HARD"])===8&&Number(categoryCounts["UPSC 2027 EXPECTED LEVEL"])===8;
    if(updated.exists!==true||count!==TARGET_COUNT||!mixValid){
      await appsScript("saveGeminiMcqSchedulerState",[date,{...checkpoint,attempts:Number(checkpoint.attempts||0)+1,nextAttemptAt:Date.now()+60*1000,lastAttemptAt:Date.now()}]);
      const detail=`Waiting for exact bank mix; Easy ${Number(mix.Easy)||0}/8, Hard ${Number(mix.Hard)||0}/8, UPSC PYQ-style Easy (new) ${Number(categoryCounts["UPSC PYQ EASY"])||0}/8, UPSC PYQ-style Hard (new) ${Number(categoryCounts["UPSC PYQ HARD"])||0}/8, UPSC 2027 expected-level ${Number(categoryCounts["UPSC 2027 EXPECTED LEVEL"])||0}/8.`;
      await logGeminiEvent({date,event:"bank_validation",status:"pending",questionsSaved:count,detail});
      try{await sendErrorNotification({date,stage:"question-bank validation pending",error:detail,bankCount:count,willRetry:true});}
      catch(e){console.error("[gemini-daily-mcq-scheduler] private diagnostic delivery failed:",safeTelegramError(e?.message));}
      return jsonResult(200,{ok:true,pending:true,bankCount:count,required:TARGET_COUNT,date});
    }
    if(generatedAndSaved){
      const difficultySummary={Hard:Number(mix.Hard)||0,Easy:Number(mix.Easy)||0,"UPSC-level":Number(mix["UPSC-level"])||0};
      await logGeminiEvent({date,event:"generation_full_bank",status:"success",geminiModel:generatedModel,questionsSaved:count,durationMs:generationDurationMs,detail:`Database read-back confirmed the saved 40-question bank and complete mix. Hard ${difficultySummary.Hard}, Easy ${difficultySummary.Easy}, UPSC-level ${difficultySummary["UPSC-level"]}.`});
    }

    stage="activate newly completed question bank";
    const activation=await appsScript("activateGeminiMcqPool",[context]);
    if(activation.activated!==true||activation.count!==TARGET_COUNT)throw new Error("The new question bank was not confirmed active; the previous active bank remains available to students.");
    await logGeminiEvent({date,event:"bank_activation",status:"success",questionsSaved:TARGET_COUNT,detail:`New ${date} revision for ${hasTodayPlan?`study-plan date ${planDate}`:"daily Current Affairs"} is fully validated and is now active. The previous bank was retained until this activation.`});

    stage="send Telegram completion notification";
    const noticeKey=`gemini_mcq_ready_${date}_${planDate}`;
    const claim=await appsScript("claimNotification",[noticeKey]);
    if(claim.claimed){
      await sendReadyNotification(planDate,plan,count,mix);
      await appsScript("markNotificationSent",[noticeKey]);
    }else if(claim.reason!=="already_sent"){
      return jsonResult(200,{ok:true,ready:true,notificationPending:true,bankCount:count,date});
    }
    await appsScript("saveGeminiMcqSchedulerState",[date,{...checkpoint,notified:true,bankCount:count,completedAt:Date.now(),nextAttemptAt:0}]);
    await logGeminiEvent({date,event:"bank_ready",status:"complete",questionsSaved:count,detail:`All 40 questions stored, validated and activated; Telegram completion notification sent or already recorded. Bank mix: Easy ${Number(mix.Easy)||0}/8, Hard ${Number(mix.Hard)||0}/8, UPSC PYQ-style Easy (new) ${Number(categoryCounts["UPSC PYQ EASY"])||0}/8, UPSC PYQ-style Hard (new) ${Number(categoryCounts["UPSC PYQ HARD"])||0}/8, UPSC 2027 Expected Level ${Number(categoryCounts["UPSC 2027 EXPECTED LEVEL"])||0}/8.`});
    return jsonResult(200,{ok:true,ready:true,notified:true,bankCount:count,date});
  }catch(error){
    const safeError=safeTelegramError(error?.message||"Scheduler failure");
    try{await appsScript("saveGeminiMcqSchedulerState",[date,{...(checkpoint||{}),attempts:Number(checkpoint?.attempts||0)+1,nextAttemptAt:Date.now()+retryDelayFor(error),lastAttemptAt:Date.now()}]);}catch(stateError){console.warn("[gemini-daily-mcq-scheduler] retry checkpoint could not be saved:",safeTelegramError(stateError?.message));}
    try{await logGeminiEvent({date,event:"scheduler_run",status:"deferred",detail:safeError});}
    catch(logError){console.warn("[gemini-daily-mcq-scheduler] could not persist error log:",safeTelegramError(logError?.message));}
    console.error("[gemini-daily-mcq-scheduler] run deferred:",safeError);
    try{await sendErrorNotification({date,stage,error:safeError,bankCount,willRetry:true});}
    catch(telegramError){console.error("[gemini-daily-mcq-scheduler] Telegram error alert failed:",safeTelegramError(telegramError?.message));}
    return jsonResult(200,{ok:false,pending:true,date,error:"Daily MCQ preparation will retry automatically."});
  }
}
async function dispatchBackgroundWorker(workerName) {
  const baseUrl = String(process.env.URL || process.env.DEPLOY_PRIME_URL || process.env.NETLIFY_SITE_URL || "").trim().replace(/\/$/, "");
  const secret = String(process.env.NETLIFY_API_SECRET || "").trim();
  if (!baseUrl || !secret) {
    console.error("[gemini-daily-mcq-scheduler] background dispatch is not configured (URL and NETLIFY_API_SECRET are required).");
    return jsonResult(503, { ok: false, pending: true, error: "Background worker dispatch is not configured." });
  }
  try {
    const response = await fetch(`${baseUrl}/.netlify/functions/${workerName}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-upsc-worker-secret": secret },
      body: JSON.stringify({ requestedAt: new Date().toISOString(), source: "scheduled-cron" }),
      signal: AbortSignal.timeout(7000)
    });
    if (response.status !== 202 && !response.ok) {
      const detail = (await response.text().catch(() => "")).slice(0, 240);
      throw new Error(`Background worker dispatch failed (HTTP ${response.status}): ${detail}`);
    }
    return jsonResult(200, { ok: true, dispatched: true, worker: workerName });
  } catch (error) {
    console.error("[gemini-daily-mcq-scheduler] background dispatch failed:", String(error?.message || error).slice(0, 300));
    return jsonResult(503, { ok: false, pending: true, error: "Background worker dispatch failed; the next scheduled run will retry." });
  }
}

export default adapt(() => dispatchBackgroundWorker("gemini-daily-mcq-worker-background"));
