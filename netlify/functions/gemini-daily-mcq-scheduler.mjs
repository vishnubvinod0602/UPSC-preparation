import { adapt } from "./_compat.mjs";
import { generateDailyConceptMcqs, getGeminiBankBatchDifficultyCounts, DEFAULT_FALLBACK_MODELS } from "./_gemini-mcq.mjs";
import { getAppsScriptConfig, getAppsScriptSecret } from "./_apps-script-config.mjs";

const SYSTEM_USER = { id:"0", name:"UPSC Daily MCQ Scheduler", username:"scheduler", isAdmin:false };
const TARGET_COUNT = 40;
const BATCH_SIZE = 10;
const RETRY_DELAY_MS = 5 * 60 * 1000;

async function appsScript(action,args=[]){
  const {url}=getAppsScriptConfig(),secret=getAppsScriptSecret();
  const response=await fetch(url,{method:"POST",redirect:"follow",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({secret,action,args,user:SYSTEM_USER}),signal:AbortSignal.timeout(9000)});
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
async function sendSetOneAvailableNotification(date,plan,mix={}){
  const text=[
    "📚 UPSC DAILY MCQ · SET 1 AVAILABLE",
    "",
    `Date: ${date}`,
    `Day ${plan.day}: ${plan.subject}`,
    `Topic: ${plan.focus}`,
    "",
    "The first 10 verified daily MCQs are ready.",
    `Set 1 mix: ${Number(mix.Hard)||0} Hard · ${Number(mix.Easy)||0} Easy · ${Number(mix["UPSC-level"])||0} UPSC-level`,
    "Open UPSC Study Website → Daily topic MCQs → Start 10 questions.",
    "The remaining sets are still being prepared automatically in the background."
  ].join("\n");
  return sendTelegramMessage(text);
}
async function sendReadyNotification(date,plan,bankCount=TARGET_COUNT,mix={}){
  const text=[
    "✅ UPSC DAILY QUESTION BANK UPDATE COMPLETE",
    "",
    `Date: ${date}`,
    `Day ${plan.day}: ${plan.subject}`,
    `Topic: ${plan.focus}`,
    "",
    `Verified questions saved: ${bankCount}/${TARGET_COUNT}`,
    `Difficulty distribution: ${Number(mix.Hard)||0} Hard · ${Number(mix.Easy)||0} Easy · ${Number(mix["UPSC-level"])||0} UPSC-level`,
    "",
    "Gemini generation, validation and database update are complete.",
    "Students can now open the UPSC Study Website → Daily topic MCQs and practise in sets of 10."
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
    // Netlify runs this every five minutes; the first invocation for a new
    // India date is the midnight preparation run. If a scheduled invocation
    // was missed during an outage, the next one safely catches up.
    if(!checkpoint.startedAt){
      checkpoint=(await appsScript("saveGeminiMcqSchedulerState",[date,{...checkpoint,startedAt:now.getTime(),nextAttemptAt:0,attempts:0}])).state;
    }
    if(checkpoint.notified)return jsonResult(200,{ok:true,ready:true,notified:true,date});
    if(Number(checkpoint.nextAttemptAt||0)>now.getTime())return jsonResult(200,{ok:true,pending:true,retryAt:new Date(checkpoint.nextAttemptAt).toISOString(),date});

    stage="load today's or next upcoming study plan";
    const todayResult=await appsScript("getTelegramDailyPlan",[date]);
    let plan=todayResult.item||null;
    let planSelection="today";
    if(!plan||!plan.day||!plan.subject||!plan.focus){
      const upcomingResult=await appsScript("getNextTelegramDailyPlan",[date]);
      plan=upcomingResult.item||null;
      planSelection="upcoming";
    }
    if(!plan||!plan.day||!plan.subject||!plan.focus||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(String(plan.date||""))){
      await appsScript("saveGeminiMcqSchedulerState",[date,{...checkpoint,nextAttemptAt:now.getTime()+RETRY_DELAY_MS,attempts:Number(checkpoint.attempts||0)+1}]);
      try{await sendErrorNotification({date,stage:"study plan unavailable",error:"No published study plan exists for today or any upcoming date. Preparation will retry automatically.",bankCount,willRetry:true});}
      catch(e){console.error("[gemini-daily-mcq-scheduler] private diagnostic delivery failed:",safeTelegramError(e?.message));}
      return jsonResult(200,{ok:true,pending:true,reason:"No current or upcoming study plan is published yet.",date});
    }
    const planDate=String(plan.date||date);
    // A separate revision date creates a fresh daily bank even when the same
    // upcoming planner row remains active for several calendar days.
    const context={day:Number(plan.day),date:planDate,revisionDate:date,phase:String(plan.phase||""),subject:String(plan.subject),focus:String(plan.focus),count:BATCH_SIZE};
    stage="read shared question bank";
    const pool=await appsScript("getGeminiMcqPool",[context]);
    bankCount=Math.max(0,Number(pool.count)||0);
    // If Set 1 was made ready by an earlier run, announce it before trying the
    // next Gemini batch. A later provider 503 must not suppress the group notice.
    if(bankCount>=10){
      const existingMix=pool.difficultyCounts||{};
      if(Number(existingMix.Hard)>=3&&Number(existingMix.Easy)>=2&&Number(existingMix["UPSC-level"])>=5){
        const setOneKey=`gemini_mcq_set1_ready_${date}_${planDate}`;
        try{
          const setOneClaim=await appsScript("claimNotification",[setOneKey]);
          if(setOneClaim.claimed){
            await sendSetOneAvailableNotification(planDate,plan,{Hard:3,Easy:2,"UPSC-level":5});
            await appsScript("markNotificationSent",[setOneKey]);
            await logGeminiEvent({date,event:"student_set_ready",status:"published",questionsSaved:bankCount,detail:"Set 1 became available and its Telegram group announcement was sent. Remaining sets continue in the background."});
          }
        }catch(notificationError){
          await logGeminiEvent({date,event:"student_set_ready",status:"notification_retry",questionsSaved:bankCount,detail:safeTelegramError(notificationError?.message||notificationError)});
          console.warn("[gemini-daily-mcq-scheduler] Set 1 Telegram announcement will be retried:",safeTelegramError(notificationError?.message));
        }
      }
    }
    if(bankCount<TARGET_COUNT){
      const configuredFallbacks=String(process.env.GEMINI_FALLBACK_MODELS||"").split(",").map(x=>x.trim()).filter(Boolean);
      const fallbacks=[...configuredFallbacks,...DEFAULT_FALLBACK_MODELS];
      context.difficultyCounts=getGeminiBankBatchDifficultyCounts(bankCount);
      const attemptStarted=Date.now();
      stage="Gemini question generation";
      await logGeminiEvent({date,event:"generation_batch",status:"started",questionsSaved:bankCount,detail:`Using ${planSelection} study plan dated ${planDate}. Background batch target: Hard ${context.difficultyCounts.Hard}, Easy ${context.difficultyCounts.Easy}, UPSC-level ${context.difficultyCounts["UPSC-level"]}.`});
      try{
        const generated=await generateDailyConceptMcqs(context,process.env.GEMINI_API_KEY,process.env.GEMINI_MODEL||"gemini-3.8-flash",fallbacks);
        stage="save generated questions to shared Apps Script bank";
        const saved=await appsScript("saveGeminiMcqPool",[context,generated.questions,bankCount]);
        if(saved.created===false){
          await logGeminiEvent({date,event:"generation_batch",status:"stale_batch_discarded",questionsSaved:Number(saved.count)||bankCount,detail:"Another scheduler invocation advanced the shared bank; this generated batch was discarded safely."});
        }
        const difficultySummary=generated.questions.reduce((a,q)=>{a[q.difficulty]=(a[q.difficulty]||0)+1;return a;},{Hard:0,Easy:0,"UPSC-level":0});
        await logGeminiEvent({date,event:"generation_batch",status:"success",questionsSaved:Math.min(40,bankCount+generated.questions.length),durationMs:Date.now()-attemptStarted,detail:`Validated batch saved. Hard ${difficultySummary.Hard}, Easy ${difficultySummary.Easy}, UPSC-level ${difficultySummary["UPSC-level"]}.`});
      }catch(error){
        const attempts=Number(checkpoint.attempts||0)+1;
        await appsScript("saveGeminiMcqSchedulerState",[date,{...checkpoint,attempts,nextAttemptAt:Date.now()+RETRY_DELAY_MS,lastAttemptAt:Date.now()}]);
        const safeError=safeTelegramError(error?.message||"Temporary generation failure");
        await logGeminiEvent({date,event:"generation_batch",status:"retry_scheduled",questionsSaved:bankCount,httpStatus:(String(error?.message||"").match(/HTTP\s*(\d{3})/i)||[])[1]||"",durationMs:Date.now()-attemptStarted,detail:safeError});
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
    // Publish the group notice as soon as Set 1 is complete; do not wait for all 40.
    const setOneReady=count>=10&&Number(mix.Hard)>=3&&Number(mix.Easy)>=2&&Number(mix["UPSC-level"])>=5;
    if(setOneReady){
      const setOneKey=`gemini_mcq_set1_ready_${date}_${planDate}`;
      try{
        const setOneClaim=await appsScript("claimNotification",[setOneKey]);
        if(setOneClaim.claimed){
          await sendSetOneAvailableNotification(planDate,plan,{Hard:3,Easy:2,"UPSC-level":5});
          await appsScript("markNotificationSent",[setOneKey]);
          await logGeminiEvent({date,event:"student_set_ready",status:"published",questionsSaved:count,detail:"Set 1 became available and its Telegram group announcement was sent. Remaining sets continue in the background."});
        }
      }catch(notificationError){
        await logGeminiEvent({date,event:"student_set_ready",status:"notification_retry",questionsSaved:count,detail:safeTelegramError(notificationError?.message||notificationError)});
        console.warn("[gemini-daily-mcq-scheduler] Set 1 Telegram announcement will be retried:",safeTelegramError(notificationError?.message));
      }
    }
    const mixValid=Number(mix.Hard)===10&&Number(mix.Easy)===10&&Number(mix["UPSC-level"])===20;
    if(count<TARGET_COUNT||!mixValid){
      await appsScript("saveGeminiMcqSchedulerState",[date,{...checkpoint,attempts:Number(checkpoint.attempts||0)+1,nextAttemptAt:Date.now()+60*1000,lastAttemptAt:Date.now()}]);
      const detail=`Waiting for exact bank mix; Hard ${Number(mix.Hard)||0}/10, Easy ${Number(mix.Easy)||0}/10, UPSC-level ${Number(mix["UPSC-level"])||0}/20.`;
      await logGeminiEvent({date,event:"bank_validation",status:"pending",questionsSaved:count,detail});
      try{await sendErrorNotification({date,stage:"question-bank validation pending",error:detail,bankCount:count,willRetry:true});}
      catch(e){console.error("[gemini-daily-mcq-scheduler] private diagnostic delivery failed:",safeTelegramError(e?.message));}
      return jsonResult(200,{ok:true,pending:true,bankCount:count,required:TARGET_COUNT,date});
    }

    stage="activate newly completed question bank";
    const activation=await appsScript("activateGeminiMcqPool",[context]);
    if(activation.activated!==true||activation.count!==TARGET_COUNT)throw new Error("The new question bank was not confirmed active; the previous active bank remains available to students.");
    await logGeminiEvent({date,event:"bank_activation",status:"success",questionsSaved:TARGET_COUNT,detail:`New ${date} revision for study-plan date ${planDate} is fully validated and is now active. The previous bank was retained until this activation.`});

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
    await logGeminiEvent({date,event:"bank_ready",status:"complete",questionsSaved:count,detail:"All 40 questions stored and validated; Telegram completion notification sent or already recorded. Bank mix: 10 Hard, 10 Easy, 20 UPSC-level."});
    return jsonResult(200,{ok:true,ready:true,notified:true,bankCount:count,date});
  }catch(error){
    const safeError=safeTelegramError(error?.message||"Scheduler failure");
    try{await logGeminiEvent({date,event:"scheduler_run",status:"deferred",detail:safeError});}
    catch(logError){console.warn("[gemini-daily-mcq-scheduler] could not persist error log:",safeTelegramError(logError?.message));}
    console.error("[gemini-daily-mcq-scheduler] run deferred:",safeError);
    try{await sendErrorNotification({date,stage,error:safeError,bankCount,willRetry:true});}
    catch(telegramError){console.error("[gemini-daily-mcq-scheduler] Telegram error alert failed:",safeTelegramError(telegramError?.message));}
    return jsonResult(200,{ok:false,pending:true,date,error:"Daily MCQ preparation will retry automatically."});
  }
}
export default adapt(runGeminiDailyMcqScheduler);
