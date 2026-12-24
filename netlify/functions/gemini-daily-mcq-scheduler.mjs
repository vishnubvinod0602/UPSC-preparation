import { adapt } from "./_compat.mjs";
import { generateDailyConceptMcqs, getGeminiBankBatchDifficultyCounts } from "./_gemini-mcq.mjs";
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
async function sendReadyNotification(date,plan,bankCount=TARGET_COUNT,mix={}){
  const token=String(process.env.TELEGRAM_NOTIFY_BOT_TOKEN||"");
  const chat=String(process.env.TELEGRAM_GROUP_CHAT_ID||"");
  if(!token||!chat)throw new Error("Daily MCQ Telegram completion notification is not configured.");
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
  const response=await fetch(`https://api.telegram.org/bot${token}/sendMessage`,{
    method:"POST",
    headers:{"Content-Type":"application/json"},
    body:JSON.stringify({chat_id:chat,text,disable_web_page_preview:true}),
    signal:AbortSignal.timeout(10000)
  });
  const result=await response.json().catch(()=>({}));
  if(!response.ok||result.ok!==true)throw new Error(result.description||`Telegram completion notification failed (HTTP ${response.status}).`);
  return {messageId:result.result?.message_id||null};
}
export async function runGeminiDailyMcqScheduler(){
  const now=new Date(),parts=indiaParts(now),date=`${parts.year}-${parts.month}-${parts.day}`;
  let checkpoint;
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

    const planResult=await appsScript("getTelegramDailyPlan",[date]);
    const plan=planResult.item;
    if(!plan||!plan.day||!plan.subject||!plan.focus){
      await appsScript("saveGeminiMcqSchedulerState",[date,{...checkpoint,nextAttemptAt:now.getTime()+5*60*1000,attempts:Number(checkpoint.attempts||0)+1}]);
      return jsonResult(200,{ok:true,pending:true,reason:"Today's study-plan topic is not published yet.",date});
    }
    const context={day:Number(plan.day),date,phase:String(plan.phase||""),subject:String(plan.subject),focus:String(plan.focus),count:BATCH_SIZE};
    const pool=await appsScript("getGeminiMcqPool",[context]);
    const bankCount=Math.max(0,Number(pool.count)||0);
    if(bankCount<TARGET_COUNT){
      const fallbacks=String(process.env.GEMINI_FALLBACK_MODELS||"").split(",").map(x=>x.trim()).filter(Boolean);
      context.difficultyCounts=getGeminiBankBatchDifficultyCounts(bankCount);
      const attemptStarted=Date.now();
      await logGeminiEvent({date,event:"generation_batch",status:"started",questionsSaved:bankCount,detail:`Background batch target: Hard ${context.difficultyCounts.Hard}, Easy ${context.difficultyCounts.Easy}, UPSC-level ${context.difficultyCounts["UPSC-level"]}.`});
      try{
        const generated=await generateDailyConceptMcqs(context,process.env.GEMINI_API_KEY,process.env.GEMINI_MODEL||"gemini-3.6-flash",fallbacks);
        await appsScript("saveGeminiMcqPool",[context,generated.questions]);
        const difficultySummary=generated.questions.reduce((a,q)=>{a[q.difficulty]=(a[q.difficulty]||0)+1;return a;},{Hard:0,Easy:0,"UPSC-level":0});
        await logGeminiEvent({date,event:"generation_batch",status:"success",questionsSaved:Math.min(40,bankCount+generated.questions.length),durationMs:Date.now()-attemptStarted,detail:`Validated batch saved. Hard ${difficultySummary.Hard}, Easy ${difficultySummary.Easy}, UPSC-level ${difficultySummary["UPSC-level"]}.`});
      }catch(error){
        const attempts=Number(checkpoint.attempts||0)+1;
        await appsScript("saveGeminiMcqSchedulerState",[date,{...checkpoint,attempts,nextAttemptAt:Date.now()+RETRY_DELAY_MS,lastAttemptAt:Date.now()}]);
        // Provider failures are intentionally server-side only: never post Gemini errors to Telegram.
        const safeError=String(error?.message||"Temporary generation failure").replace(/gemini-[a-z0-9.-]+/ig,"[configured model]").slice(0,350);
        await logGeminiEvent({date,event:"generation_batch",status:"retry_scheduled",questionsSaved:bankCount,httpStatus:(String(error?.message||"").match(/HTTP\\s*(\\d{3})/i)||[])[1]||"",durationMs:Date.now()-attemptStarted,detail:safeError});
        console.warn("[gemini-daily-mcq-scheduler] generation attempt failed; will retry.",safeError);
        return jsonResult(200,{ok:true,pending:true,bankCount,attempts,retryScheduled:true,date});
      }
    }

    const updated=await appsScript("getGeminiMcqPool",[context]);
    const count=Math.max(0,Number(updated.count)||0);
    const mix=updated.difficultyCounts||{};
    const mixValid=Number(mix.Hard)===10&&Number(mix.Easy)===10&&Number(mix["UPSC-level"])===20;
    if(count<TARGET_COUNT||!mixValid){
      await appsScript("saveGeminiMcqSchedulerState",[date,{...checkpoint,attempts:Number(checkpoint.attempts||0)+1,nextAttemptAt:Date.now()+60*1000,lastAttemptAt:Date.now()}]);
      await logGeminiEvent({date,event:"bank_validation",status:"pending",questionsSaved:count,detail:`Waiting for exact bank mix; Hard ${Number(mix.Hard)||0}/10, Easy ${Number(mix.Easy)||0}/10, UPSC-level ${Number(mix["UPSC-level"])||0}/20.`});
      return jsonResult(200,{ok:true,pending:true,bankCount:count,required:TARGET_COUNT,date});
    }

    const noticeKey=`gemini_mcq_ready_${date}`;
    const claim=await appsScript("claimNotification",[noticeKey]);
    if(claim.claimed){
      await sendReadyNotification(date,plan,count,mix);
      await appsScript("markNotificationSent",[noticeKey]);
    }else if(claim.reason!=="already_sent"){
      return jsonResult(200,{ok:true,ready:true,notificationPending:true,bankCount:count,date});
    }
    await appsScript("saveGeminiMcqSchedulerState",[date,{...checkpoint,notified:true,bankCount:count,completedAt:Date.now(),nextAttemptAt:0}]);
    await logGeminiEvent({date,event:"bank_ready",status:"complete",questionsSaved:count,detail:"All 40 questions stored and validated; Telegram completion notification sent or already recorded. Bank mix: 10 Hard, 10 Easy, 20 UPSC-level."});
    return jsonResult(200,{ok:true,ready:true,notified:true,bankCount:count,date});
  }catch(error){
    // Scheduler/Apps Script failures are recorded privately; never send Gemini
    // generation diagnostics to the Telegram group.
    const safeError=String(error?.message||"Scheduler failure").replace(/gemini-[a-z0-9.-]+/ig,"[configured model]").slice(0,350);
    await logGeminiEvent({date,event:"scheduler_run",status:"deferred",detail:safeError});
    console.error("[gemini-daily-mcq-scheduler] run deferred:",safeError);
    return jsonResult(200,{ok:false,pending:true,date,error:"Daily MCQ preparation will retry automatically."});
  }
}
export default adapt(runGeminiDailyMcqScheduler);
