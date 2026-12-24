import { adapt } from "./_compat.mjs";
import { generateDailyCsatSet } from "./_gemini-csat.mjs";
import { getAppsScriptConfig, getAppsScriptSecret } from "./_apps-script-config.mjs";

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
function isCsatPlan(plan){const text=[plan?.subject,plan?.focus,plan?.phase].filter(Boolean).join(" ").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();return /\bcsat\b/.test(text)&&((/\bmcq\b/.test(text)&&/\bconcept\b/.test(text))||/\bcsat concept\b/.test(text)||/\bconcept based csat\b/.test(text));}
function json(statusCode,body){return {statusCode,headers:{"Content-Type":"application/json","Cache-Control":"no-store"},body:JSON.stringify(body)};}
async function log(entry){try{await appsScript("appendGeminiMcqLog",[entry]);}catch(e){console.warn("CSAT scheduler log persistence failed:",String(e?.message||e));}}
async function notifyReady(plan){const token=String(process.env.TELEGRAM_NOTIFY_BOT_TOKEN||"").trim(),chat=String(process.env.TELEGRAM_GROUP_CHAT_ID||"").trim();if(!token||!chat)return;const text=["✅ UPSC DAILY CSAT BANK READY","",`Date: ${plan.date}`,`Day ${plan.day}: ${plan.subject}`,`Topic: ${plan.focus}`,"","40 shared questions prepared in four 10-question sets.","Each set: 2 passage questions · 5 logical reasoning · 3 quantitative aptitude.","Students can now open Daily Concept MCQ."];const r=await fetch(`https://api.telegram.org/bot${token}/sendMessage`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({chat_id:chat,text,disable_web_page_preview:true}),signal:AbortSignal.timeout(10000)});const j=await r.json().catch(()=>({}));if(!r.ok||j.ok!==true)throw new Error(j.description||`Telegram HTTP ${r.status}`);}
export async function runGeminiDailyCsatScheduler(){
  const parts=indiaParts(),revisionDate=`${parts.year}-${parts.month}-${parts.day}`;let plan=null;
  try{
    const today=await appsScript("getTelegramDailyPlan",[revisionDate]);plan=today.item||null;
    if(!plan||!plan.day||!plan.subject||!plan.focus){const upcoming=await appsScript("getNextTelegramDailyPlan",[revisionDate]);plan=upcoming.item||null;}
    if(!plan||!isCsatPlan(plan))return json(200,{ok:true,skipped:true,reason:"Today's selected planner item is not CSAT MCQ Concept.",revisionDate});
    const context={date:String(plan.date),day:Number(plan.day),revisionDate,subject:String(plan.subject),focus:String(plan.focus)};
    const pool=await appsScript("getGeminiCsatPool",[context]);const count=Math.max(0,Number(pool.count)||0);
    if(count>=4){await appsScript("saveGeminiCsatRetryState",[revisionDate,0]);await log({date:revisionDate,event:"csat_bank_ready",status:"complete",questionsSaved:40,detail:`Four validated CSAT sets are available for planner Day ${context.day}.`});const noticeKey=`gemini_csat_ready_${revisionDate}_${context.date}_${context.day}`;const claim=await appsScript("claimNotification",[noticeKey]);if(claim.claimed){try{await notifyReady(plan);await appsScript("markNotificationSent",[noticeKey]);}catch(e){console.warn("CSAT completion notification failed:",String(e?.message||e));}}return json(200,{ok:true,ready:true,count:40,revisionDate});}
    const retryState=await appsScript("getGeminiCsatRetryState",[revisionDate]);
    if(Number(retryState.nextAttemptAt||0)>Date.now())return json(200,{ok:true,pending:true,rateLimited:true,retryAt:new Date(Number(retryState.nextAttemptAt)).toISOString(),revisionDate});
    const started=Date.now();
    try{
      const generated=await generateDailyCsatSet(process.env.GEMINI_API_KEY,process.env.GEMINI_MODEL||"gemini-3.8-flash",{...context,sharedConcept:pool.sharedConcept||null,batchIndex:count});
      const saved=await appsScript("saveGeminiCsatPool",[context,generated,count,count]);
      await appsScript("saveGeminiCsatRetryState",[revisionDate,0]);
      await log({date:revisionDate,event:"csat_generation_batch",status:saved.created===false?"stale_batch":"success",questionsSaved:Math.min(40,(Number(saved.count)||count)*10),durationMs:Date.now()-started,detail:`CSAT batch ${count+1}/4 ${saved.created===false?"was not appended because another scheduler advanced the bank":"validated and saved"}; model ${generated.model}.`});
      return json(200,{ok:true,pending:Number(saved.count)<4,count:Number(saved.count)||count,revisionDate});
    }catch(error){
      const retryMs=Math.max(RETRY_DELAY_MS,Number(error.retryAfterMs)||RETRY_DELAY_MS);
      const retryAt=Date.now()+Math.min(24*60*60*1000,retryMs);
      await appsScript("saveGeminiCsatRetryState",[revisionDate,retryAt]);
      await log({date:revisionDate,event:"csat_generation_batch",status:"retry_scheduled",httpStatus:error.code==="GEMINI_RATE_LIMITED"?429:"",questionsSaved:count*10,detail:`${String(error.message||error).slice(0,800)} Retry after approximately ${Math.ceil(retryMs/60000)} minute(s).`});
      console.warn("CSAT bank preparation deferred:",String(error.message||error));
      return json(200,{ok:true,pending:true,rateLimited:error.code==="GEMINI_RATE_LIMITED",retryAfterMs:retryMs,count:count*10,revisionDate});
    }
  }catch(error){console.error("CSAT scheduler failed:",String(error.message||error));return json(200,{ok:false,pending:true,error:"CSAT bank preparation will retry on the next scheduled run."});}
}
export default adapt(runGeminiDailyCsatScheduler);
