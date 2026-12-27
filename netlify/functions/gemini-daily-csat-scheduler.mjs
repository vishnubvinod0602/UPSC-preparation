import { getGeminiApiKeys, withGeminiApiKey } from "./_gemini-api-keys.mjs";
import { validateCsatBankStorageContract } from "./_csat-bank-contract.mjs";
import { adapt } from "./_compat.mjs";
import { generateDailyCsatSet } from "./_gemini-csat.mjs";
import { getAppsScriptConfig, getAppsScriptSecret } from "./_apps-script-config.mjs";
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

const SYSTEM_USER={id:"0",name:"UPSC Daily CSAT Scheduler",username:"csat-scheduler",isAdmin:false};
const RETRY_DELAY_MS=5*60*1000;
async function appsScript(action,args=[]){
  const {url}=getAppsScriptConfig(),secret=getAppsScriptSecret();
  const response=await fetch(url,{method:"POST",redirect:"follow",headers:{"Content-Type":"application/json"},body:JSON.stringify({secret,action,args,user:SYSTEM_USER}),signal:AbortSignal.timeout(20000)});
  const result=await response.json().catch(()=>({}));
  if(!response.ok||result.ok!==true)throw new Error(result.error||`Apps Script ${action} failed (HTTP ${response.status}).`);
  return result;
}
function indiaParts(date=new Date()){const p=new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(date);return Object.fromEntries(p.map(x=>[x.type,x.value]));}
function isCsatPlan(plan){return isCsatPlannerDay(plan);}
function json(statusCode,body){return {statusCode,headers:{"Content-Type":"application/json","Cache-Control":"no-store"},body:JSON.stringify(body)};}
async function log(entry){try{await appsScript("appendGeminiMcqLog",[entry]);}catch(e){console.warn("CSAT scheduler log persistence failed:",String(e?.message||e));}}
async function notifyReady(plan){const token=String(process.env.TELEGRAM_NOTIFY_BOT_TOKEN||"").trim(),chat=String(process.env.TELEGRAM_GROUP_CHAT_ID||"").trim();if(!token||!chat)return;const text=["✅ UPSC DAILY CSAT BANK READY","",`Date: ${plan.date}`,`Day ${plan.day}: ${plan.subject}`,`Topic: ${plan.focus}`,"",isCsatPlan(plan)?"40 shared CSAT questions generated together in one Gemini request and delivered in four 10-question sets.":"A shared CSAT follow-up bank is ready for the GS planner day.",isCsatPlan(plan)?"Each set: 2 passages × 2 questions (4 comprehension) · 2 logical reasoning · 2 quantitative aptitude · 2 decision-making.":"On this non-CSAT planner day, students unlock 4 CSAT questions after the GS bank: 2 passage comprehension (one per passage), 1 logical reasoning and 1 quantitative aptitude.","Students can now open Daily Concept MCQ."];const r=await fetch(`https://api.telegram.org/bot${token}/sendMessage`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({chat_id:chat,text,disable_web_page_preview:true}),signal:AbortSignal.timeout(10000)});const j=await r.json().catch(()=>({}));if(!r.ok||j.ok!==true)throw new Error(j.description||`Telegram HTTP ${r.status}`);}
export async function runGeminiDailyCsatScheduler(){
  const parts=indiaParts(),revisionDate=`${parts.year}-${parts.month}-${parts.day}`;let plan=null;
  try{
    const today=await appsScript("getTelegramDailyPlan",[revisionDate]);plan=today.item||null;
    const candidateDay=Number(plan?.day);
    const hasTodayPlan=!!(plan&&Number.isInteger(candidateDay)&&candidateDay>=1&&candidateDay<=108&&String(plan.date||"").trim()===revisionDate&&String(plan.subject||"").trim()&&String(plan.focus||"").trim());
    if(!hasTodayPlan)plan={day:0,date:revisionDate,phase:"Daily Current Affairs",subject:"Current Affairs",focus:"UPSC-relevant developments from official PIB releases; connect current developments to relevant GS concepts."};
    const fullMode=isCsatPlan(plan);const bankMode=fullMode?"full":"mini";const context={...buildSharedMcqContext(plan,revisionDate),bankMode};

    // Strict sequencing: never start CSAT generation until the matching day's
    // shared GS bank has been completely generated and saved (all 40 questions).
    // This is checked on every cron invocation, so GS retries naturally delay CSAT.
    if(fullMode){
      const caStatus=await appsScript("getCurrentAffairsQuestionBankStatus",[]);
      if(!caStatus.ready||Number(caStatus.count)<40){
        await log({date:revisionDate,event:"csat_generation_gate",status:"waiting_for_current_affairs_bank",questionsSaved:Number(caStatus.count)||0,detail:"Full CSAT-day generation waits for an administrator Current Affairs JSON bank with at least 40 questions. No Gemini GS fallback is allowed."});
        return json(200,{ok:true,pending:true,blocked:true,reason:"Waiting for the administrator Current Affairs question bank.",gsQuestionsSaved:Number(caStatus.count)||0,gsQuestionsRequired:40,revisionDate});
      }
      const caDaily=await appsScript("prepareCurrentAffairsDailyBank",[{date:revisionDate,schedulerToken:"CA_DAILY_SCHEDULER_INTERNAL"}]);
      if(caDaily.ready!==true||Number(caDaily.count)!==40)throw new Error("Current Affairs GS daily bank is not ready.");
    }else{
      const gsContext={...buildSharedMcqContext(plan,revisionDate),count:40};
      const gsPool=await appsScript("getGeminiMcqPool",[gsContext]);
      const gsCount=Math.max(0,Number(gsPool.count)||0);
      if(gsCount<40){
        await log({date:revisionDate,event:"csat_generation_gate",status:"waiting_for_gs",questionsSaved:gsCount,detail:`CSAT mini-bank generation waits for the matching Gemini GS bank to reach 40/40. Current GS bank: ${gsCount}/40.`});
        return json(200,{ok:true,pending:true,blocked:true,reason:"Waiting for the complete planner-specific GS Gemini bank before starting the four-question CSAT mini-bank.",gsQuestionsSaved:gsCount,gsQuestionsRequired:40,revisionDate});
      }
    }

    const pool=await appsScript("getGeminiCsatPool",[context]);const count=Math.max(0,Number(pool.count)||0);
    const requiredSets=1;if(count>=requiredSets){await appsScript("saveGeminiCsatRetryState",[revisionDate,0]);await log({date:revisionDate,event:"csat_bank_ready",status:"complete",questionsSaved:fullMode?40:4,detail:`${fullMode?"One validated 40-question bank generated in a single Gemini request":"One validated shared mini-practice bank (4 delivered questions)"} is available for planner Day ${context.day}.`});const noticeKey=`gemini_csat_ready_${bankMode}_${revisionDate}_${context.date}_${context.day}`;const claim=await appsScript("claimNotification",[noticeKey]);if(claim.claimed){try{await notifyReady(plan);await appsScript("markNotificationSent",[noticeKey]);}catch(e){console.warn("CSAT completion notification failed:",String(e?.message||e));}}return json(200,{ok:true,ready:true,count:fullMode?40:4,bankMode,revisionDate});}
    const retryState=await appsScript("getGeminiCsatRetryState",[revisionDate]);
    if(Number(retryState.nextAttemptAt||0)>Date.now())return json(200,{ok:true,pending:true,rateLimited:true,retryAt:new Date(Number(retryState.nextAttemptAt)).toISOString(),revisionDate});
    const started=Date.now();
    try{
      const csatModel=String(process.env.GEMINI_CSAT_MODEL||process.env.GEMINI_MODEL||"gemini-3.8-flash").trim();
      const generated=(await withGeminiApiKey(apiKey=>generateDailyCsatSet(apiKey,csatModel,{...context,sharedConcept:pool.sharedConcept||null,batchIndex:count}),{keys:getGeminiApiKeys(),label:"Gemini CSAT generation"})).value;
      validateCsatBankStorageContract(generated,bankMode);
      const saved=await appsScript("saveGeminiCsatPool",[context,generated,count,count]);
      await appsScript("saveGeminiCsatRetryState",[revisionDate,0]);
      await log({date:revisionDate,event:"csat_generation_batch",status:saved.created===false?"stale_batch":"success",geminiModel:generated.model||csatModel||"unknown",questionsSaved:Number(saved.count)>0?(fullMode?40:4):0,durationMs:Date.now()-started,detail:`CSAT ${bankMode} bank ${count+1}/${requiredSets} ${saved.created===false?"was not appended because another scheduler advanced the bank":"generated in one request, validated and saved"}; model ${generated.model}.`});
      return json(200,{ok:true,pending:Number(saved.count)<requiredSets,count:Number(saved.count)||count,requiredSets,bankMode,revisionDate});
    }catch(error){
      const retryMs=Math.max(RETRY_DELAY_MS,Number(error.retryAfterMs)||RETRY_DELAY_MS);
      const retryAt=Date.now()+Math.min(24*60*60*1000,retryMs);
      await appsScript("saveGeminiCsatRetryState",[revisionDate,retryAt]);
      await log({date:revisionDate,event:"csat_generation_batch",status:"retry_scheduled",geminiModel:process.env.GEMINI_CSAT_MODEL||process.env.GEMINI_MODEL||"unknown",httpStatus:error.code==="GEMINI_RATE_LIMITED"?429:"",questionsSaved:count*(fullMode?10:4),detail:`${String(error.message||error).slice(0,800)} Retry after approximately ${Math.ceil(retryMs/60000)} minute(s).`});
      console.warn("CSAT bank preparation deferred:",String(error.message||error));
      return json(200,{ok:true,pending:true,rateLimited:error.code==="GEMINI_RATE_LIMITED",retryAfterMs:retryMs,count:count>0?(fullMode?40:4):0,total:fullMode?40:4,bankMode,revisionDate});
    }
  }catch(error){console.error("CSAT scheduler failed:",String(error.message||error));return json(200,{ok:false,pending:true,error:"CSAT bank preparation will retry on the next scheduled run."});}
}
async function dispatchBackgroundWorker(workerName) {
  const baseUrl = String(process.env.URL || process.env.DEPLOY_PRIME_URL || process.env.NETLIFY_SITE_URL || "").trim().replace(/\/$/, "");
  const secret = String(process.env.NETLIFY_API_SECRET || "").trim();
  if (!baseUrl || !secret) {
    console.error("[gemini-daily-csat-scheduler] background dispatch is not configured (URL and NETLIFY_API_SECRET are required).");
    return json(503, { ok: false, pending: true, error: "Background worker dispatch is not configured." });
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
    return json(200, { ok: true, dispatched: true, worker: workerName });
  } catch (error) {
    console.error("[gemini-daily-csat-scheduler] background dispatch failed:", String(error?.message || error).slice(0, 300));
    return json(503, { ok: false, pending: true, error: "Background worker dispatch failed; the next scheduled run will retry." });
  }
}

export default adapt(() => dispatchBackgroundWorker("gemini-daily-csat-worker-background"));
