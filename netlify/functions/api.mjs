import { adapt } from "./_compat.mjs";
import { google } from "googleapis";
import { jwtVerify } from "jose";
import { randomUUID } from "node:crypto";

const ISSUER = "https://oauth.telegram.org";
const JWKS = new URL("https://oauth.telegram.org/.well-known/jwks.json");
const RECORD_HEADERS = ["CreatedAt","UpdatedAt","OwnerId","RecordType","RecordId","Ciphertext","IV"];
const META_HEADERS = ["Key","Value"];
const DEFAULT_SCHEDULE = {
  timezone:"Asia/Kolkata",
  daily:{enabled:true,time:"07:00"},
  csat:{enabled:true,time:"19:00"},
  revision:{enabled:true,time:"08:00"},
  mock:{enabled:true,time:"07:00",daysBefore:1}
};
const MOCK_DATES = ["2027-04-15","2027-04-19","2027-04-23","2027-04-27","2027-05-01","2027-05-05","2027-05-09","2027-05-13","2027-05-17","2027-05-20"];

function env(name) { const v=process.env[name]; if(!v) throw new Error(`Missing Netlify environment variable: ${name}`); return v; }
function parseCookies(header="") {
  return Object.fromEntries(header.split(";").map(x=>x.trim()).filter(Boolean).map(x=>{
    const i=x.indexOf("="); return [decodeURIComponent(x.slice(0,i)),decodeURIComponent(x.slice(i+1))];
  }));
}
function cookie(name,value,maxAge=3600) {
  return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}
function json(statusCode,body,headers={}) {
  return {statusCode,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store",...headers},body:JSON.stringify(body)};
}
async function sheets() {
  const raw=Buffer.from(env("GOOGLE_SERVICE_ACCOUNT_JSON_B64"),"base64").toString("utf8");
  const credentials=JSON.parse(raw);
  const auth=new google.auth.JWT({email:credentials.client_email,key:credentials.private_key,scopes:["https://www.googleapis.com/auth/spreadsheets"]});
  return google.sheets({version:"v4",auth});
}
const spreadsheetId=()=>env("GOOGLE_SPREADSHEET_ID");
async function ensureTabs(s) {
  const meta=await s.spreadsheets.get({spreadsheetId:spreadsheetId()});
  const names=new Set((meta.data.sheets||[]).map(x=>x.properties.title));
  const requests=[];
  for(const title of ["EncryptedRecords","AppMeta","SentNotifications"]) if(!names.has(title)) requests.push({addSheet:{properties:{title}}});
  if(requests.length) await s.spreadsheets.batchUpdate({spreadsheetId:spreadsheetId(),requestBody:{requests}});
  const vals=await s.spreadsheets.values.get({spreadsheetId:spreadsheetId(),range:"EncryptedRecords!A1:G1"}).catch(()=>({data:{values:[]}}));
  if(!vals.data.values?.length) await s.spreadsheets.values.update({spreadsheetId:spreadsheetId(),range:"EncryptedRecords!A1:G1",valueInputOption:"RAW",requestBody:{values:[RECORD_HEADERS]}});
  const m=await s.spreadsheets.values.get({spreadsheetId:spreadsheetId(),range:"AppMeta!A1:B20"}).catch(()=>({data:{values:[]}}));
  if(!m.data.values?.length) {
    const salt=randomUUID().replaceAll("-","")+randomUUID().replaceAll("-","");
    await s.spreadsheets.values.update({spreadsheetId:spreadsheetId(),range:"AppMeta!A1:B3",valueInputOption:"RAW",requestBody:{values:[META_HEADERS,["KDF_SALT",salt],["TELEGRAM_SCHEDULE",JSON.stringify(DEFAULT_SCHEDULE)]]}});
  } else if(!(m.data.values||[]).some(r=>r[0]==="KDF_SALT")) {
    await s.spreadsheets.values.append({spreadsheetId:spreadsheetId(),range:"AppMeta!A:B",valueInputOption:"RAW",requestBody:{values:[["KDF_SALT",randomUUID().replaceAll("-","")+randomUUID().replaceAll("-","")]]}});
  }
}
async function metaGet(s,key) {
  const r=await s.spreadsheets.values.get({spreadsheetId:spreadsheetId(),range:"AppMeta!A:B"});
  const row=(r.data.values||[]).find(x=>x[0]===key); return row?.[1]||null;
}
async function metaSet(s,key,value) {
  const r=await s.spreadsheets.values.get({spreadsheetId:spreadsheetId(),range:"AppMeta!A:B"});
  const rows=r.data.values||[]; const i=rows.findIndex(x=>x[0]===key);
  if(i>=0) await s.spreadsheets.values.update({spreadsheetId:spreadsheetId(),range:`AppMeta!B${i+1}`,valueInputOption:"RAW",requestBody:{values:[[value]]}});
  else await s.spreadsheets.values.append({spreadsheetId:spreadsheetId(),range:"AppMeta!A:B",valueInputOption:"RAW",requestBody:{values:[[key,value]]}});
}
function allowedIds() {
  const ids=env("ALLOWED_TELEGRAM_IDS").split(",").map(x=>x.trim()).filter(Boolean);
  if(ids.length!==2 || ids.some(x=>!/^\d+$/.test(x)) || new Set(ids).size!==2) throw new Error("ALLOWED_TELEGRAM_IDS must contain exactly two different numeric Telegram user IDs.");
  return ids;
}
function adminId() {
  const id=env("ADMIN_TELEGRAM_ID").trim();
  if(!allowedIds().includes(id)) throw new Error("ADMIN_TELEGRAM_ID must be one of the two approved Telegram IDs.");
  return id;
}
async function sessionUser(event) {
  const c=parseCookies(event.headers.cookie||""); const token=c.study_session;
  if(!token) throw new Error("Please sign in with Telegram.");
  const secret=new TextEncoder().encode(env("SESSION_SECRET"));
  const {payload}=await jwtVerify(token,secret,{issuer:"upsc-study-group",audience:"upsc-study-group"});
  const id=String(payload.tgId||"");
  if(!allowedIds().includes(id)) throw new Error("This Telegram account is not approved.");
  return {id,name:String(payload.name||""),username:String(payload.username||""),isAdmin:id===adminId()};
}
async function requireAdmin(event) { const u=await sessionUser(event); if(!u.isAdmin) throw new Error("Administrator access only."); return u; }
function validateRecord(r) {
  const types=["progress","mock","error","csat","pyq","revision"];
  if(!r||!types.includes(String(r.recordType))||!r.ciphertext||!r.iv) throw new Error("Incomplete encrypted record.");
  if(String(r.ciphertext).length>90000||String(r.iv).length>100) throw new Error("Encrypted record is too large or invalid.");
}
async function getRecords(s) {
  const r=await s.spreadsheets.values.get({spreadsheetId:spreadsheetId(),range:"EncryptedRecords!A:G"});
  return (r.data.values||[]).slice(1);
}
async function findRow(s,id) {
  const rows=await getRecords(s); return rows.findIndex(r=>String(r[4])===String(id));
}
function getSchedule(raw) { try { return {...DEFAULT_SCHEDULE,...JSON.parse(raw||"{}")}; } catch { return DEFAULT_SCHEDULE; } }
function validateSchedule(s) {
  const out={timezone:"Asia/Kolkata"};
  for(const k of ["daily","csat","revision","mock"]) {
    const x=s?.[k]||{};
    if(!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(String(x.time||""))) throw new Error(`Invalid time for ${k}.`);
    out[k]={enabled:x.enabled===true,time:x.time};
    if(k==="mock") { const d=Number(x.daysBefore); if(!Number.isInteger(d)||d<0||d>14) throw new Error("Mock notice must be 0–14 days."); out[k].daysBefore=d; }
  }
  return out;
}
async function telegramSend(text) {
  const token=env("TELEGRAM_NOTIFY_BOT_TOKEN"), chat=env("TELEGRAM_GROUP_CHAT_ID");
  const r=await fetch(`https://api.telegram.org/bot${token}/sendMessage`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({chat_id:chat,text,disable_web_page_preview:true})});
  const data=await r.json(); if(!r.ok||!data.ok) throw new Error(data.description||"Telegram send failed.");
}
async function handler(event) {
  try {
    if(event.httpMethod!=="POST") return json(405,{error:"POST required."});
    const body=JSON.parse(event.body||"{}"); const args=body.args||[];
    const action=new URL(event.rawUrl).searchParams.get("action");
    const user=await sessionUser(event);
    const s=await sheets(); await ensureTabs(s);
    if(action==="authenticate") {
      const salt=await metaGet(s,"KDF_SALT");
      return json(200,{ok:true,id:user.id,name:user.name,username:user.username,student:allowedIds().indexOf(user.id)===0?"Student 1":"Student 2",isAdmin:user.isAdmin,allowedIds:allowedIds(),kdfSalt:salt});
    }
    if(action==="listRecords") {
      const rows=await getRecords(s);
      return json(200,{ok:true,currentEmail:user.id,records:rows.filter(r=>r.length>=7).map(r=>({createdAt:r[0],updatedAt:r[1],ownerEmail:String(r[2]),recordType:String(r[3]),recordId:String(r[4]),ciphertext:String(r[5]),iv:String(r[6])}))});
    }
    if(action==="saveRecord") {
      const r=args[0]; validateRecord(r); const now=new Date().toISOString(), id=randomUUID();
      await s.spreadsheets.values.append({spreadsheetId:spreadsheetId(),range:"EncryptedRecords!A:G",valueInputOption:"RAW",requestBody:{values:[[now,now,user.id,r.recordType,id,r.ciphertext,r.iv]]}});
      return json(200,{ok:true,recordId:id});
    }
    if(action==="updateRecord"||action==="deleteRecord") {
      const [recordId,r]=args; const rows=await getRecords(s); const i=rows.findIndex(x=>String(x[4])===String(recordId));
      if(i<0) throw new Error("Record not found.");
      const row=rows[i], sheetRow=i+2;
      if(String(row[2])!==user.id) throw new Error("You can modify only your own records.");
      if(action==="deleteRecord") {
        const meta=await s.spreadsheets.get({spreadsheetId:spreadsheetId()});
        const sheet=meta.data.sheets.find(x=>x.properties.title==="EncryptedRecords");
        await s.spreadsheets.batchUpdate({spreadsheetId:spreadsheetId(),requestBody:{requests:[{deleteDimension:{range:{sheetId:sheet.properties.sheetId,dimension:"ROWS",startIndex:sheetRow-1,endIndex:sheetRow}}}]}});
        return json(200,{ok:true});
      }
      validateRecord(r); if(String(row[3])!==String(r.recordType)) throw new Error("Record type cannot be changed.");
      await s.spreadsheets.values.update({spreadsheetId:spreadsheetId(),range:`EncryptedRecords!B${sheetRow}:G${sheetRow}`,valueInputOption:"RAW",requestBody:{values:[[new Date().toISOString(),row[2],row[3],row[4],r.ciphertext,r.iv]]}});
      return json(200,{ok:true});
    }
    if(action==="getAdminSettings") {
      const a=await requireAdmin(event), raw=await metaGet(s,"TELEGRAM_SCHEDULE");
      return json(200,{ok:true,adminLabel:a.name||("Telegram ID "+a.id),schedule:getSchedule(raw),telegramConfigured:!!process.env.TELEGRAM_NOTIFY_BOT_TOKEN,recipientsConfigured:!!process.env.TELEGRAM_GROUP_CHAT_ID});
    }
    if(action==="saveAdminSettings") {
      await requireAdmin(event); const clean=validateSchedule(args[0]); await metaSet(s,"TELEGRAM_SCHEDULE",JSON.stringify(clean));
      return json(200,{ok:true,schedule:clean});
    }
    if(action==="sendTelegramTest") {
      await requireAdmin(event); await telegramSend("UPSC CSE Study Group: notification bot test successful."); return json(200,{ok:true});
    }
    return json(404,{error:"Unknown action."});
  } catch(e) { return json(400,{error:e.message||"Request failed."}); }
}

export default adapt(handler);
