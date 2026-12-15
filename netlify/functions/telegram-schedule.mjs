import { adapt } from "./_compat.mjs";
import { google } from "googleapis";
const DEFAULT={timezone:"Asia/Kolkata",daily:{enabled:true,time:"07:00"},csat:{enabled:true,time:"19:00"},revision:{enabled:true,time:"08:00"},mock:{enabled:true,time:"07:00",daysBefore:1}};
const MOCK=["2027-04-15","2027-04-19","2027-04-23","2027-04-27","2027-05-01","2027-05-05","2027-05-09","2027-05-13","2027-05-17","2027-05-20"];
async function handler(event) {
 const raw=Buffer.from(process.env.GOOGLE_SERVICE_ACCOUNT_JSON_B64,"base64").toString("utf8"), cred=JSON.parse(raw);
 const auth=new google.auth.JWT({email:cred.client_email,key:cred.private_key,scopes:["https://www.googleapis.com/auth/spreadsheets"]});
 const api=google.sheets({version:"v4",auth}), id=process.env.GOOGLE_SPREADSHEET_ID;
 const vals=await api.spreadsheets.values.get({spreadsheetId:id,range:"AppMeta!A:B"});
 const rows=vals.data.values||[], scheduleRow=rows.find(r=>r[0]==="TELEGRAM_SCHEDULE");
 let s=DEFAULT; try{s={...DEFAULT,...JSON.parse(scheduleRow?.[1]||"{}")};}catch{}
 const now=new Date(), fmt=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"});
 const date=fmt.format(now), parts=new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Kolkata",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(now);
 const [hh,mm]=parts.split(":").map(Number), minute=hh*60+mm;
 const due=[];
 for(const k of ["daily","csat","revision"]) if(s[k]?.enabled){const [h,m]=s[k].time.split(":").map(Number);if(minute>=h*60+m&&minute<h*60+m+5) due.push({key:k+"_"+date,text:({daily:"Daily UPSC study reminder: update today's progress and complete your planned targets.",csat:"CSAT reminder: complete your daily 30-minute CSAT practice.",revision:"Revision check: review your revision planner and error log."})[k]});}
 if(s.mock?.enabled){const target=new Date(now.getTime()+Number(s.mock.daysBefore||0)*86400000);const targetDate=fmt.format(target);const [h,m]=s.mock.time.split(":").map(Number);if(minute>=h*60+m&&minute<h*60+m+5&&MOCK.includes(targetDate))due.push({key:"mock_"+date+"_"+targetDate,text:`Reminder: GS full-length mock ${MOCK.indexOf(targetDate)+1} is scheduled for ${targetDate}.`});}
 const sent=await api.spreadsheets.values.get({spreadsheetId:id,range:"SentNotifications!A:B"}).catch(()=>({data:{values:[]}}));
 const seen=new Set((sent.data.values||[]).map(r=>r[0]));
 const token=process.env.TELEGRAM_NOTIFY_BOT_TOKEN, chat=process.env.TELEGRAM_GROUP_CHAT_ID;
 for(const item of due){if(seen.has(item.key))continue;const r=await fetch(`https://api.telegram.org/bot${token}/sendMessage`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({chat_id:chat,text:item.text})});const j=await r.json();if(!r.ok||!j.ok)throw new Error(j.description||"Telegram send failed");await api.spreadsheets.values.append({spreadsheetId:id,range:"SentNotifications!A:B",valueInputOption:"RAW",requestBody:{values:[[item.key,new Date().toISOString()]]}});}
 return {statusCode:200,body:"ok"};
}

export default adapt(handler);
