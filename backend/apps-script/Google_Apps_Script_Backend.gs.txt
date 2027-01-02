/**
 * UPSC CSE STUDY GROUP — Google Apps Script backend
 * Compatible with the existing Netlify + Telegram OIDC architecture.
 *
 * Uses the original hardcoded Spreadsheet ID.
 * Keeps existing encrypted records and KDF_SALT unchanged.
 * Stores passkey credentials, short-lived challenges, and per-credential encrypted study-key wrappers.
 *
 * REQUIRED SCRIPT PROPERTY:
 * NETLIFY_API_SECRET
 *
 * IMPORTANT:
 * - Do not run setupDatabase() for the passkey update.
 * - Do not change KDF_SALT.
 * - Do not delete or edit EncryptedRecords.
 * - Existing passphrase login remains required until a later
 *   encryption-key migration is completed and verified.
 */
const SPREADSHEET_ID = "10yKU8Qwm2cFpigkx1Ku5F9fYqqOAKcKOdTJu65Vmdi8";
const APP_TITLE = "UPSC CSE Study Group";
const RECORDS_SHEET = "EncryptedRecords";
const META_SHEET = "AppMeta";
const SENT_SHEET = "SentNotifications";
const TELEGRAM_DAILY_PLAN_SHEET = "TelegramDailyPlan";
const TELEGRAM_CHECKLIST_SHEET = "TelegramChecklistProgress";
const PASSKEY_SHEET = "PasskeyCredentials";
const PASSKEY_WRAP_SHEET = "PasskeyKeyWraps";
const WEEKLY_REPORT_SHEET = "WeeklyReportSnapshots";
const GOOGLE_CALENDAR_STUDENTS_SHEET = "GoogleCalendarStudents";
const GOOGLE_CALENDAR_SHARED_PROPERTY = "UPSC_SHARED_108_CALENDAR_ID";
const GOOGLE_CALENDAR_EVENT_REGISTRY_SHEET = "GoogleCalendarEventRegistry";
const WEEKLY_REPORT_HEADERS = ["WeekStart","WeekEnd","StudentId","StudentName","SnapshotJSON","UpdatedAt"];
const DEFAULT_SCHEDULE = {
  timezone: "Asia/Kolkata",
  daily: { enabled: true, time: "07:00" },
  newspaper: { enabled: true, time: "06:30" },
  csat: { enabled: true, time: "19:00" },
  revision: { enabled: true, time: "08:00" },
  mock: { enabled: true, time: "07:00", daysBefore: 1 }
};
const RECORD_HEADERS = ["CreatedAt","UpdatedAt","OwnerId","RecordType","RecordId","Ciphertext","IV"];
const META_HEADERS = ["Key","Value"];
const ALLOWED_RECORD_TYPES = ["progress","mock","error","csat","pyq","revision","syllabus","masterplan","csatmock","mri","groupstats","questionbank"];

function jsonResponse(data) { return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON); }
function getDatabase() { return SpreadsheetApp.openById(SPREADSHEET_ID); }
function getSpreadsheet_() { return getDatabase(); }
function getSecret() {
  const secret=PropertiesService.getScriptProperties().getProperty("NETLIFY_API_SECRET");
  if(!secret||secret.length<32) throw new Error("Apps Script API secret is missing or invalid.");
  return secret;
}
function constantTimeEqual_(a,b) {
  a=String(a);b=String(b);if(a.length!==b.length)return false;
  let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0;
}

/* DATABASE INITIALISATION
   Do not run this function as part of the passkey update.
   It is retained for compatibility with the existing project.
*/
function setupDatabase() {
  const ss = getDatabase();
  const tabs = {
    EncryptedRecords: RECORD_HEADERS,
    AppMeta: META_HEADERS,
    SentNotifications: ["CreatedAt", "Type", "Recipient", "Status"]
  };

  Object.entries(tabs).forEach(([name, headers]) => {
    let sheet = ss.getSheetByName(name);
    if (!sheet) sheet = ss.insertSheet(name);
    if (sheet.getLastRow() === 0) sheet.appendRow(headers);
  });

  if (!getMeta("KDF_SALT")) {
    const salt =
      Utilities.getUuid().replace(/-/g, "") +
      Utilities.getUuid().replace(/-/g, "");
    setMeta("KDF_SALT", salt);
  }

  if (!getMeta("TELEGRAM_SCHEDULE")) {
    setMeta("TELEGRAM_SCHEDULE", JSON.stringify(DEFAULT_SCHEDULE));
  }

  return "Database ready.";
}

function getSheet(name) {
  const sheet=getDatabase().getSheetByName(name);
  if(!sheet)throw new Error("Database sheet missing: "+name);
  return sheet;
}
function getMeta(key) {
  const rows=getSheet(META_SHEET).getDataRange().getValues();
  for(let i=1;i<rows.length;i++)if(String(rows[i][0])===key)return String(rows[i][1]||"");
  return null;
}
function setMeta(key,value) {
  const sheet=getSheet(META_SHEET),rows=sheet.getDataRange().getValues();
  for(let i=1;i<rows.length;i++)if(String(rows[i][0])===key){sheet.getRange(i+1,2).setValue(value);return;}
  sheet.appendRow([key,value]);
}
function getKdfSalt_() {
  const salt=getMeta("KDF_SALT");
  if(!salt)throw new Error("KDF_SALT is missing. Do not generate a new salt for existing encrypted records.");
  return salt;
}
function getRecordRows() {
  const sheet=getSheet(RECORDS_SHEET),lastRow=sheet.getLastRow();
  if(lastRow<2)return [];
  return sheet.getRange(2,1,lastRow-1,7).getValues();
}
function getOrCreateSentNotificationsSheet_() {
  const ss=getDatabase();let sheet=ss.getSheetByName(SENT_SHEET);
  if(!sheet)sheet=ss.insertSheet(SENT_SHEET);
  if(sheet.getLastRow()===0)sheet.appendRow(["CreatedAt","Type","Recipient","Status"]);
  return sheet;
}
function getUser(data) {
  const user=data&&data.user?data.user:{},id=String(user.id||"");
  if(!/^\d+$/.test(id))throw new Error("Invalid authenticated user.");
  if(typeof user.isAdmin!=="boolean")throw new Error("Verified administrator status is missing.");
  return {id,name:String(user.name||""),username:String(user.username||""),isAdmin:user.isAdmin===true};
}
function requireAdmin_(user) { if(!user||user.isAdmin!==true)throw new Error("Administrator access only."); }
function getSchedule(raw) {
  let saved={};try{saved=JSON.parse(raw||"{}");}catch(e){saved={};}
  return {timezone:"Asia/Kolkata",daily:{...DEFAULT_SCHEDULE.daily,...(saved.daily||{})},newspaper:{...DEFAULT_SCHEDULE.newspaper,...(saved.newspaper||{})},csat:{...DEFAULT_SCHEDULE.csat,...(saved.csat||{})},revision:{...DEFAULT_SCHEDULE.revision,...(saved.revision||{})},mock:{...DEFAULT_SCHEDULE.mock,...(saved.mock||{})}};
}
function validateSchedule(schedule) {
  const result={timezone:"Asia/Kolkata"};
  ["daily","newspaper","csat","revision","mock"].forEach(key=>{
    const item=schedule&&schedule[key]?schedule[key]:(DEFAULT_SCHEDULE[key]||{}),time=String(item.time||"");
    if(!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time))throw new Error("Invalid time for "+key+".");
    result[key]={enabled:item.enabled===true,time};
    if(key==="mock"){const days=Number(item.daysBefore);if(!Number.isInteger(days)||days<0||days>14)throw new Error("Mock notice must be 0–14 days.");result.mock.daysBefore=days;}
  });
  return result;
}

const RECORD_CHUNKS_SHEET_ = "EncryptedRecordChunks";
const RECORD_CHUNK_SIZE_ = 45000;
const RECORD_CHUNK_MARKER_ = "__UPSC_CHUNKED_V1__:";
function getRecordChunksSheet_() {
  const ss=getDatabase();
  let sh=ss.getSheetByName(RECORD_CHUNKS_SHEET_);
  if(!sh){sh=ss.insertSheet(RECORD_CHUNKS_SHEET_);sh.appendRow(["RecordId","OwnerId","Part","CiphertextChunk"]);}
  return sh;
}
function deleteRecordChunks_(recordId) {
  const sh=getRecordChunksSheet_(),last=sh.getLastRow();
  if(last<2)return;
  const vals=sh.getRange(2,1,last-1,4).getValues();
  for(let i=vals.length-1;i>=0;i--)if(String(vals[i][0])===String(recordId))sh.deleteRow(i+2);
}
function storeRecordCiphertext_(recordId,ownerId,ciphertext) {
  const value=String(ciphertext);
  if(value.length<=RECORD_CHUNK_SIZE_)return value;
  const sh=getRecordChunksSheet_(),rows=[];
  for(let i=0;i<value.length;i+=RECORD_CHUNK_SIZE_)
    rows.push([String(recordId),String(ownerId),rows.length,value.slice(i,i+RECORD_CHUNK_SIZE_)]);
  sh.getRange(sh.getLastRow()+1,1,rows.length,4).setValues(rows);
  return RECORD_CHUNK_MARKER_+rows.length;
}
function loadRecordCiphertext_(recordId,storedValue) {
  const marker=String(storedValue||"");
  if(!marker.startsWith(RECORD_CHUNK_MARKER_))return marker;
  const count=Number(marker.slice(RECORD_CHUNK_MARKER_.length));
  if(!Number.isInteger(count)||count<1||count>100)throw new Error("Encrypted record chunk metadata is invalid.");
  const sh=getRecordChunksSheet_(),last=sh.getLastRow();
  if(last<2)throw new Error("Encrypted record chunks are missing.");
  const vals=sh.getRange(2,1,last-1,4).getValues()
    .filter(r=>String(r[0])===String(recordId))
    .sort((a,b)=>Number(a[2])-Number(b[2]));
  if(vals.length!==count)throw new Error("Encrypted record is incomplete ("+vals.length+"/"+count+" chunks).");
  for(let i=0;i<count;i++)if(Number(vals[i][2])!==i)throw new Error("Encrypted record chunk sequence is invalid.");
  return vals.map(r=>String(r[3]||"")).join("");
}

function validateRecord(record) {
  if(!record||!ALLOWED_RECORD_TYPES.includes(String(record.recordType))||!record.ciphertext||!record.iv)throw new Error("Incomplete encrypted record.");
  if(String(record.ciphertext).length>4500000||String(record.iv).length>100)throw new Error("Encrypted record is too large or invalid (maximum 4.5 MB).");
}
/**
 * SERVER-SIDE READ ISOLATION
 * Private records are returned only to their owner.
 * The shared master plan is the sole cross-student record type.
 * Admin status does not grant read access to another student's private records.
 */
function listRecords(user) {
  if (!user || !/^\d+$/.test(String(user.id || ""))) {
    throw new Error("A verified student identity is required to read records.");
  }
  const rows = getRecordRows();
  const visible = rows.filter(row => {
    if (!row || row.length < 7) return false;
    const ownerId = String(row[2] || "");
    const recordType = String(row[3] || "");
    // Only the master plan and explicitly limited aggregate snapshots are shared.
    if (recordType === "masterplan" || recordType === "groupstats" || recordType === "questionbank") return true;
    return ownerId === String(user.id);
  });
  // Keep only the newest aggregate snapshot for each student.
  const latestStats = {};
  visible.forEach(row => {
    if (String(row[3]) !== "groupstats") return;
    const owner = String(row[2] || "");
    const stamp = String(row[1] || "");
    if (!latestStats[owner] || stamp > String(latestStats[owner][1] || "")) latestStats[owner] = row;
  });
  const records = visible.filter(row => String(row[3]) !== "groupstats" || latestStats[String(row[2] || "")] === row)
    .map(row => ({
      createdAt: row[0], updatedAt: row[1], ownerEmail: String(row[2]),
      recordType: String(row[3]), recordId: String(row[4]),
      ciphertext: loadRecordCiphertext_(String(row[4]),row[5]), iv: String(row[6])
    }));
  return { ok: true, currentEmail: String(user.id), records };
}
function publishGroupStats(user,args) {
  const record = args[0];
  if (!record || String(record.recordType) !== "groupstats") throw new Error("Invalid group comparison snapshot.");
  validateRecord(record);
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const sheet = getSheet(RECORDS_SHEET), rows = getRecordRows();
    let index = -1;
    rows.forEach((row, i) => { if (String(row[2]) === String(user.id) && String(row[3]) === "groupstats" && (index < 0 || String(row[1] || "") > String(rows[index][1] || ""))) index = i; });
    const now = new Date().toISOString();
    if (index >= 0) {
      const rowNumber = index + 2;
      sheet.getRange(rowNumber, 2, 1, 6).setValues([[now, String(user.id), "groupstats", String(rows[index][4]), record.ciphertext, record.iv]]);
      return { ok: true, recordId: String(rows[index][4]), updatedAt: now };
    }
    const id = Utilities.getUuid();
    sheet.appendRow([now, now, String(user.id), "groupstats", id, record.ciphertext, record.iv]);
    return { ok: true, recordId: id, updatedAt: now };
  } finally { lock.releaseLock(); }
}

function saveRecord(user,args) {
  const record=args[0];validateRecord(record);
  if(String(record.recordType)==="groupstats")throw new Error("Group comparison snapshots must use the dedicated publish action.");
  if(String(record.recordType)==="masterplan"||String(record.recordType)==="questionbank")requireAdmin_(user);
  const requestedKey=String(record.idempotencyKey||"").trim();
  if(requestedKey && !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestedKey))throw new Error("Invalid idempotency key.");
  const now=new Date().toISOString(),id=requestedKey||Utilities.getUuid(),lock=LockService.getScriptLock();lock.waitLock(10000);
  try{
    const sheet=getSheet(RECORDS_SHEET),rows=getRecordRows();
    if(requestedKey){
      const existing=rows.find(row=>String(row[4])===id);
      if(existing){if(String(existing[2])!==String(user.id)||String(existing[3])!==String(record.recordType))throw new Error("Idempotency key is already assigned to another record.");return {ok:true,recordId:id,duplicate:true};}
    }
    const stored=storeRecordCiphertext_(id,user.id,record.ciphertext);sheet.appendRow([now,now,user.id,record.recordType,id,stored,record.iv]);
  } finally {lock.releaseLock();}
  return {ok:true,recordId:id};
}
function updateOrDeleteRecord(user,action,args) {
  const recordId=String(args[0]||"").trim();
  if(!recordId)throw new Error("A valid record ID is required.");
  if(action!=="updateRecord"&&action!=="deleteRecord")throw new Error("Unsupported record operation.");
  // Serialize lookup + ownership verification + row mutation. Spreadsheet row
  // numbers can shift during concurrent saves/deletes, so the entire operation
  // must be protected by the same script lock used by saveRecord().
  const lock=LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet=getSheet(RECORDS_SHEET),rows=getRecordRows();
    const index=rows.findIndex(row=>String(row[4])===recordId);
    if(index<0)throw new Error("Record not found.");
    const row=rows[index],sheetRow=index+2,ownerId=String(row[2]),existingType=String(row[3]);
    if(existingType==="groupstats")throw new Error("Group comparison snapshots are managed by the dedicated publish action.");
    if(existingType==="masterplan"||existingType==="questionbank"){
      requireAdmin_(user);
      if(ownerId!==user.id)throw new Error("Shared administrator records must remain owned by the administrator.");
    } else if(ownerId!==user.id) {
      throw new Error("You can modify only your own records.");
    }
    if(action==="deleteRecord"){
      deleteRecordChunks_(recordId);
      sheet.deleteRow(sheetRow);
      SpreadsheetApp.flush();
      return {ok:true,recordId,deleted:true};
    }
    const record=args[1];
    validateRecord(record);
    if(existingType!==String(record.recordType))throw new Error("Record type cannot be changed.");
    deleteRecordChunks_(recordId);
    const stored=storeRecordCiphertext_(recordId,ownerId,record.ciphertext);
    sheet.getRange(sheetRow,2,1,6).setValues([[new Date().toISOString(),row[2],row[3],row[4],stored,record.iv]]);
    SpreadsheetApp.flush();
    return {ok:true,recordId,updated:true};
  } finally {
    lock.releaseLock();
  }
}

function getTelegramProfile(user,args) {
  const id=String(user.id);
  const key="TELEGRAM_DISPLAY_NAME_"+id;
  const saved=String(getMeta(key)||"").trim();
  const fallback=String(user.name||user.username||"").trim();
  const photo=Array.isArray(args)&&args[0]===true?String(getMeta("TELEGRAM_PROFILE_PHOTO_"+id)||""):"";
  return {ok:true,displayName:(saved||fallback).slice(0,60),customized:!!saved,profilePhotoDataUrl:photo};
}
function saveTelegramProfilePhoto(user,args) {
  const dataUrl=String(args[0]||"").trim();
  const key="TELEGRAM_PROFILE_PHOTO_"+String(user.id);
  if(!dataUrl){setMeta(key,"");return {ok:true,profilePhotoDataUrl:"",removed:true};}
  if(dataUrl.length>42000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(dataUrl))throw new Error("Profile photo must be a compressed JPEG smaller than 30 KB.");
  const encoded=dataUrl.substring(dataUrl.indexOf(",")+1);
  let bytes;try{bytes=Utilities.base64Decode(encoded);}catch(_){throw new Error("Profile photo data is invalid.");}
  if(bytes.length<100||bytes.length>31000||bytes[0]!==255||bytes[1]!==216||bytes[bytes.length-2]!==255||bytes[bytes.length-1]!==217)throw new Error("Profile photo must be a valid JPEG smaller than 31 KB.");
  setMeta(key,dataUrl);
  return {ok:true,profilePhotoDataUrl:dataUrl,removed:false};
}
function saveTelegramProfile(user,args) {
  const name=String(args[0]||"").trim().replace(/\s+/g," ");
  if(name.length<2||name.length>60)throw new Error("Display name must contain 2 to 60 characters.");
  if(/[\u0000-\u001f\u007f]/.test(name))throw new Error("Display name contains unsupported characters.");
  setMeta("TELEGRAM_DISPLAY_NAME_"+String(user.id),name);
  return {ok:true,displayName:name,customized:true};
}


const PREVIOUS_CHECKLIST_CODE_HASH_KEY_="PREVIOUS_CHECKLIST_ACCESS_CODE_HASH";
const PREVIOUS_CHECKLIST_CODE_SALT_KEY_="PREVIOUS_CHECKLIST_ACCESS_CODE_SALT";
function previousChecklistCodeHash_(code,salt){
  const bytes=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,String(salt)+"|"+String(code),Utilities.Charset.UTF_8);
  return Utilities.base64Encode(bytes);
}
function getPreviousChecklistAccessCodeStatus_(user){
  requireAdmin_(user);
  const props=PropertiesService.getScriptProperties();
  return {ok:true,configured:!!props.getProperty(PREVIOUS_CHECKLIST_CODE_HASH_KEY_)};
}
function savePreviousChecklistAccessCode_(user,args){
  requireAdmin_(user);
  const code=String(args[0]||"");
  if(code.length<8||code.length>64||!/[A-Za-z]/.test(code)||!/[0-9]/.test(code))throw new Error("Use 8–64 characters with at least one letter and one number.");
  const salt=Utilities.getUuid()+Utilities.getUuid();
  const props=PropertiesService.getScriptProperties();
  props.setProperties({[PREVIOUS_CHECKLIST_CODE_SALT_KEY_]:salt,[PREVIOUS_CHECKLIST_CODE_HASH_KEY_]:previousChecklistCodeHash_(code,salt)});
  return {ok:true,configured:true,message:"Previous-day checklist access code saved. Share it privately with students."};
}
function clearPreviousChecklistAccessCode_(user){
  requireAdmin_(user);
  const props=PropertiesService.getScriptProperties();
  props.deleteProperty(PREVIOUS_CHECKLIST_CODE_HASH_KEY_);props.deleteProperty(PREVIOUS_CHECKLIST_CODE_SALT_KEY_);
  return {ok:true,configured:false};
}
function setPreviousDayChecklist_(user,args){
  if(!user||!/^[0-9]+$/.test(String(user.id||"")))throw new Error("Verified student identity required.");
  const date=String(args[0]||""),taskId=String(args[1]||""),desired=args[2]===true,code=String(args[3]||"");
  if(!isRealIsoDate_(date)||date>=Utilities.formatDate(new Date(),Session.getScriptTimeZone()||"Asia/Kolkata","yyyy-MM-dd"))throw new Error("This access code is only required and accepted for a previous date.");
  const props=PropertiesService.getScriptProperties(),hash=props.getProperty(PREVIOUS_CHECKLIST_CODE_HASH_KEY_),salt=props.getProperty(PREVIOUS_CHECKLIST_CODE_SALT_KEY_);
  if(!hash||!salt)throw new Error("The administrator has not configured a previous-day checklist access code.");
  if(code.length<8||code.length>64||previousChecklistCodeHash_(code,salt)!==hash)throw new Error("Incorrect previous-day checklist access code.");
  return setTelegramChecklist_(user,[date,taskId,desired]);
}

function getAdminSettings(user) {
  requireAdmin_(user);
  return {ok:true,adminLabel:user.name||("Telegram ID "+user.id),schedule:getSchedule(getMeta("TELEGRAM_SCHEDULE")),telegramConfigured:false,recipientsConfigured:false};
}
function saveAdminSettings(user,args) {
  requireAdmin_(user);const clean=validateSchedule(args[0]);setMeta("TELEGRAM_SCHEDULE",JSON.stringify(clean));return {ok:true,schedule:clean};
}
function getSentNotificationKeys() {
  const sheet=getSheet(SENT_SHEET),lastRow=sheet.getLastRow();if(lastRow<2)return {ok:true,keys:[]};
  return {ok:true,keys:sheet.getRange(2,2,lastRow-1,1).getValues().flat().map(v=>String(v||"")).filter(Boolean)};
}
function claimNotification(args) {
  const key = String(args[0] || "");
  if (!/^[a-zA-Z0-9_-]{1,150}$/.test(key)) throw new Error("Invalid notification key.");
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const sheet = getOrCreateSentNotificationsSheet_();
    const last = sheet.getLastRow();
    if (last >= 2) {
      const rows = sheet.getRange(2, 1, last - 1, 4).getValues();
      for (let i = 0; i < rows.length; i++) {
        if (String(rows[i][1]) !== key) continue;
        const status = String(rows[i][3] || "");
        if (status === "sent") return { ok: true, claimed: false, reason: "already_sent" };
        const age = Date.now() - new Date(rows[i][0]).getTime();
        if (status === "claimed" && Number.isFinite(age) && age < 2 * 60 * 1000)
          return { ok: true, claimed: false, reason: "already_claimed" };
        sheet.getRange(i + 2, 1).setValue(new Date().toISOString());
        sheet.getRange(i + 2, 4).setValue("claimed");
        return { ok: true, claimed: true, reclaimed: true };
      }
    }
    sheet.appendRow([new Date().toISOString(), key, "group", "claimed"]);
    return { ok: true, claimed: true, reclaimed: false };
  } finally { lock.releaseLock(); }
}

function markNotificationSent(args) {
  const key=String(args[0]||"");if(!/^[a-zA-Z0-9_-]{1,150}$/.test(key))throw new Error("Invalid notification key.");
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  try{
    const sheet=getOrCreateSentNotificationsSheet_(),lastRow=sheet.getLastRow();
    if(lastRow>=2){const rows=sheet.getRange(2,1,lastRow-1,4).getValues();for(let i=0;i<rows.length;i++){if(String(rows[i][1])!==key)continue;if(String(rows[i][3])==="sent")return {ok:true,alreadySent:true};sheet.getRange(i+2,1).setValue(new Date().toISOString());sheet.getRange(i+2,4).setValue("sent");return {ok:true,alreadySent:false};}}
    sheet.appendRow([new Date().toISOString(),key,"group","sent"]);return {ok:true,alreadySent:false};
  }finally{lock.releaseLock();}
}

/* ================= PASSKEY PHASE 1 =================
 * Credential public keys and short-lived challenges only.
 * No private key, passphrase, PRF output, or study-record key is stored here.
 */
const PASSKEY_HEADERS=["UserId","CredentialId","PublicKey","Counter","Transports","DeviceType","BackedUp","PrfSalt","CreatedAt","UpdatedAt"];
function getPasskeySheet_() {
  const ss=getDatabase();let sheet=ss.getSheetByName(PASSKEY_SHEET);
  if(!sheet){sheet=ss.insertSheet(PASSKEY_SHEET);sheet.appendRow(PASSKEY_HEADERS);sheet.setFrozenRows(1);}
  return sheet;
}
function passkeyListCacheKey_(userId) {
  // User-scoped cache: never share credential metadata across student accounts.
  return "passkeys_v1_" + String(userId || "").replace(/[^A-Za-z0-9_-]/g, "_").slice(0, 80);
}
function invalidatePasskeyListCache_(userId) {
  try { CacheService.getScriptCache().remove(passkeyListCacheKey_(userId)); } catch (e) { /* cache is an optimization only */ }
}
function listPasskeys(user) {
  const cache = CacheService.getScriptCache(), cacheKey = passkeyListCacheKey_(user.id);
  // Device-list reads are frequent after login and when opening Settings. A
  // short-lived per-user cache avoids repeated SpreadsheetApp cold reads. The
  // cache is invalidated immediately after passkey registration/revocation.
  try {
    const cached = cache.get(cacheKey);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (parsed && parsed.ok === true && Array.isArray(parsed.credentials)) return parsed;
    }
  } catch (e) { /* malformed/expired cache falls through to authoritative sheet */ }

  const sheet=getPasskeySheet_(),last=sheet.getLastRow();
  if(last<2) {
    const empty={ok:true,credentials:[]};
    try { cache.put(cacheKey, JSON.stringify(empty), 20); } catch (e) {}
    return empty;
  }
  // Read only the columns needed by the passkey record, not the two timestamp columns.
  const rows=sheet.getRange(2,1,last-1,8).getValues();
  const result={ok:true,credentials:rows.filter(r=>String(r[0])===String(user.id)).map(r=>({
    credentialId:String(r[1]),publicKey:String(r[2]),counter:Number(r[3]||0),
    transports:JSON.parse(String(r[4]||"[]")),deviceType:String(r[5]||"unknown"),
    backedUp:String(r[6])==="true"||r[6]===true,prfSalt:String(r[7]||"")
  }))};
  try { cache.put(cacheKey, JSON.stringify(result), 20); } catch (e) { /* large cache entries must not break passkey operations */ }
  return result;
}
function savePasskeyChallenge(user,args) {
  const item=args[0]||{},purpose=String(item.purpose||""),challengeId=String(item.challengeId||"");
  if(!["registration","authentication"].includes(purpose)||!item.challenge||!Number.isFinite(Number(item.expiresAt)))throw new Error("Invalid passkey challenge.");
  if(!/^[A-Za-z0-9_-]{16,64}$/.test(challengeId))throw new Error("A unique passkey challenge ID is required.");
  const key="WEBAUTHN_"+purpose.toUpperCase()+"_"+user.id+"_"+challengeId;
  PropertiesService.getScriptProperties().setProperty(key,JSON.stringify({challenge:String(item.challenge),prfSalt:String(item.prfSalt||""),expiresAt:Number(item.expiresAt)}));
  return {ok:true};
}
function consumePasskeyChallenge(user,args) {
  const item=args[0]||{},purpose=String(item.purpose||""),challengeId=String(item.challengeId||"");
  if(!["registration","authentication"].includes(purpose)||!/^[A-Za-z0-9_-]{16,64}$/.test(challengeId))throw new Error("Invalid passkey challenge reference.");
  const props=PropertiesService.getScriptProperties(),key="WEBAUTHN_"+purpose.toUpperCase()+"_"+user.id+"_"+challengeId,lock=LockService.getScriptLock();
  lock.waitLock(10000);
  try{const raw=props.getProperty(key);props.deleteProperty(key);if(!raw)return {ok:true};try{return {ok:true,...JSON.parse(raw)};}catch(e){return {ok:true};}}
  finally{lock.releaseLock();}
}
function passkeyLoginDirectory_(){
  const sheet=getPasskeySheet_(),last=sheet.getLastRow();if(last<2)return {ok:true,credentials:[]};
  const rows=sheet.getRange(2,1,last-1,PASSKEY_HEADERS.length).getValues();
  return {ok:true,credentials:rows.filter(r=>/^\d+$/.test(String(r[0]))).map(r=>({userId:String(r[0]),credentialId:String(r[1]),publicKey:String(r[2]),counter:Number(r[3]||0),transports:JSON.parse(String(r[4]||"[]")),deviceType:String(r[5]||"unknown"),backedUp:String(r[6])==="true"||r[6]===true,prfSalt:String(r[7]||"")}))};
}
function passkeyLoginRateLimit_(args){
  const item=args[0]||{},key=String(item.key||"");if(!/^[A-Za-z0-9_-]{20,64}$/.test(key))throw new Error("Invalid login rate-limit key.");
  const props=PropertiesService.getScriptProperties(),lock=LockService.getScriptLock();lock.waitLock(10000);
  try{const now=Date.now(),storageKey="PASSKEY_LOGIN_RATE_"+key;let state={start:now,count:0};try{state=JSON.parse(props.getProperty(storageKey)||"null")||state;}catch(e){}
    if(now-Number(state.start)>15*60*1000)state={start:now,count:0};state.count=Number(state.count||0)+1;props.setProperty(storageKey,JSON.stringify(state));
    if(state.count>24)throw new Error("Too many passkey login attempts. Wait 15 minutes and try again.");return {ok:true,remaining:24-state.count};
  }finally{lock.releaseLock();}
}

/** Stage 1 of discoverable passkey login: rate limit, read the credential
 * directory and consume the one-time challenge in one Web App execution. */
function preparePasskeyLoginVerification_(args) {
  const item=args[0]||{},challengeId=String(item.challengeId||"");
  if(!/^[A-Za-z0-9_-]{16,64}$/.test(challengeId))throw new Error("Invalid passkey challenge reference.");
  passkeyLoginRateLimit_([{key:item.key}]);
  const directory=passkeyLoginDirectory_();
  const saved=consumePasskeyChallenge({id:"PASSKEY_LOGIN"},[{purpose:"authentication",challengeId}]);
  if(!saved.challenge||Number(saved.expiresAt)<Date.now())throw new Error("Passkey login expired. Please try again.");
  return {ok:true,credentials:directory.credentials||[],challenge:saved.challenge,expiresAt:saved.expiresAt};
}

/** Stage 2 after Netlify verifies the WebAuthn assertion. Updates the
 * authenticator counter and returns only the student's profile and encrypted
 * wrapper. No PRF output or plaintext study key is accepted or returned. */
function finalizePasskeyLogin_(user,args) {
  const item=args[0]||{},credentialId=String(item.credentialId||""),counter=Number(item.counter);
  if(!/^[A-Za-z0-9_-]{20,1024}$/.test(credentialId)||!Number.isSafeInteger(counter)||counter<0)throw new Error("Invalid passkey finalisation payload.");
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  try {
    const passkeys=getPasskeySheet_(),last=passkeys.getLastRow();
    if(last<2)throw new Error("Passkey not found.");
    const rows=passkeys.getRange(2,1,last-1,PASSKEY_HEADERS.length).getValues();
    const index=rows.findIndex(r=>String(r[0])===user.id&&String(r[1])===credentialId);
    if(index<0)throw new Error("Passkey not found for this student.");
    passkeys.getRange(index+2,4).setValue(counter);
    passkeys.getRange(index+2,10).setValue(new Date().toISOString());

    const wrapSheet=getPasskeyWrapSheet_(),wrapLast=wrapSheet.getLastRow();
    let wrap=null;
    if(wrapLast>=2){
      const wrapRows=wrapSheet.getRange(2,1,wrapLast-1,7).getValues();
      const row=wrapRows.find(r=>String(r[0])===user.id&&String(r[1])===credentialId);
      if(row)wrap={version:Number(row[2]),iv:String(row[3]),wrappedKey:String(row[4])};
    }
    return {ok:true,profile:{id:user.id,name:user.name,username:user.username,isAdmin:user.isAdmin,kdfSalt:getKdfSalt_()},wrap:wrap};
  } finally {lock.releaseLock();}
}
function savePasskey(user,args) {
  const c=args[0]||{};
  if(!/^[A-Za-z0-9_-]{20,1024}$/.test(String(c.credentialId||""))||
     !/^[A-Za-z0-9_-]+$/.test(String(c.publicKey||""))||
     !/^[A-Za-z0-9_-]{32,128}$/.test(String(c.prfSalt||"")))throw new Error("Invalid passkey credential data.");
  const transports=Array.isArray(c.transports)?c.transports.filter(x=>["usb","nfc","ble","internal","hybrid","smart-card"].includes(String(x))):[];
  const sheet=getPasskeySheet_(),last=sheet.getLastRow(),lock=LockService.getScriptLock();lock.waitLock(10000);
  try{
    const rows=last<2?[]:sheet.getRange(2,1,last-1,PASSKEY_HEADERS.length).getValues();
    if(rows.some(r=>String(r[1])===String(c.credentialId)))throw new Error("This passkey is already registered.");
    const now=new Date().toISOString();
    sheet.appendRow([user.id,String(c.credentialId),String(c.publicKey),Number(c.counter||0),JSON.stringify(transports),String(c.deviceType||"unknown"),c.backedUp===true?"true":"false",String(c.prfSalt),now,now]);
  }finally{lock.releaseLock();}
  invalidatePasskeyListCache_(user.id);
  return {ok:true};
}
function getPasskeyWrapSheet_() {
  const ss=getDatabase();let sheet=ss.getSheetByName(PASSKEY_WRAP_SHEET);
  if(!sheet){sheet=ss.insertSheet(PASSKEY_WRAP_SHEET);sheet.appendRow(["UserId","CredentialId","Version","IV","WrappedKey","CreatedAt","UpdatedAt"]);sheet.setFrozenRows(1);}
  return sheet;
}
function savePasskeyKeyWrap(user,args) {
  const item=args[0]||{},credentialId=String(item.credentialId||""),iv=String(item.iv||""),wrappedKey=String(item.wrappedKey||"");
  if(!/^[A-Za-z0-9_-]{20,1024}$/.test(credentialId)||!/^[A-Za-z0-9_-]{16,64}$/.test(iv)||!/^[A-Za-z0-9_-]{40,256}$/.test(wrappedKey)||Number(item.version)!==1)throw new Error("Invalid passkey key-wrap payload.");
  const creds=listPasskeys(user).credentials||[];if(!creds.some(c=>c.credentialId===credentialId))throw new Error("Passkey is not registered to this student.");
  const sheet=getPasskeyWrapSheet_(),lock=LockService.getScriptLock();lock.waitLock(10000);
  try {
    const last=sheet.getLastRow(),rows=last<2?[]:sheet.getRange(2,1,last-1,7).getValues();
    const index=rows.findIndex(r=>String(r[0])===user.id&&String(r[1])===credentialId),now=new Date().toISOString();
    const row=[user.id,credentialId,1,iv,wrappedKey,index>=0?rows[index][5]:now,now];
    if(index>=0)sheet.getRange(index+2,1,1,7).setValues([row]);else sheet.appendRow(row);
  } finally {lock.releaseLock();}
  return {ok:true,saved:true};
}
function getPasskeyKeyWrap(user,args) {
  const credentialId=String((args[0]||{}).credentialId||"");
  if(!credentialId)throw new Error("Credential ID is required.");
  const creds=listPasskeys(user).credentials||[];if(!creds.some(c=>c.credentialId===credentialId))throw new Error("Passkey is not registered to this student.");
  const sheet=getPasskeyWrapSheet_(),last=sheet.getLastRow();if(last<2)return {ok:true,wrap:null};
  const rows=sheet.getRange(2,1,last-1,7).getValues(),r=rows.find(x=>String(x[0])===user.id&&String(x[1])===credentialId);
  return {ok:true,wrap:r?{version:Number(r[2]),iv:String(r[3]),wrappedKey:String(r[4])}:null};
}
function updatePasskeyCounter(user,args) {
  const c=args[0]||{},sheet=getPasskeySheet_(),last=sheet.getLastRow();if(last<2)throw new Error("Passkey not found.");
  const rows=sheet.getRange(2,1,last-1,PASSKEY_HEADERS.length).getValues();
  const index=rows.findIndex(r=>String(r[0])===user.id&&String(r[1])===String(c.credentialId));
  if(index<0)throw new Error("Passkey not found.");
  sheet.getRange(index+2,4).setValue(Number(c.counter||0));
  sheet.getRange(index+2,10).setValue(new Date().toISOString());
  return {ok:true};
}



/* ================= PASSKEY RECOVERY & DEVICE MANAGEMENT =================
 * QR carries a random, short-lived bearer token only. Sheets store its SHA-256
 * hash. Approval never reveals or transfers a study-record encryption key.
 */
const PASSKEY_RECOVERY_SHEET="PasskeyRecoveryRequests";
function recoverySheet_(){const ss=getDatabase();let sh=ss.getSheetByName(PASSKEY_RECOVERY_SHEET);if(!sh){sh=ss.insertSheet(PASSKEY_RECOVERY_SHEET);sh.appendRow(["RequestId","TokenHash","UserId","Status","CreatedAt","ExpiresAt","ApprovedBy","ApprovedAt","RequestType"]);sh.setFrozenRows(1);}return sh;}
function recoveryHash_(token){return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,String(token),Utilities.Charset.UTF_8)).replace(/=+$/g,"");}
function createPasskeyRecoveryRequest(user,args){const token=String((args[0]||{}).token||"");if(!/^[A-Za-z0-9_-]{32,128}$/.test(token))throw new Error("Invalid recovery token.");const sh=recoverySheet_(),now=Date.now(),lock=LockService.getScriptLock();lock.waitLock(10000);try{const last=sh.getLastRow();if(last>=2){const rows=sh.getRange(2,1,last-1,9).getValues();if(rows.some(r=>String(r[2])===user.id&&String(r[3])==="PENDING"&&Number(r[5])>now))throw new Error("You already have a pending recovery request.");}const id=Utilities.getUuid();sh.appendRow([id,recoveryHash_(token),user.id,"PENDING",new Date(now).toISOString(),now+5*60*1000,"","","RECOVERY"]);return {ok:true,requestId:id,expiresAt:now+5*60*1000};}finally{lock.releaseLock();}}
function getPasskeyRecoveryStatus(user,args){const token=String((args[0]||{}).token||"");if(!/^[A-Za-z0-9_-]{32,128}$/.test(token))throw new Error("Invalid recovery token.");const sh=recoverySheet_(),last=sh.getLastRow();if(last<2)return {ok:true,status:"NOT_FOUND"};const rows=sh.getRange(2,1,last-1,9).getValues(),r=rows.find(x=>String(x[1])===recoveryHash_(token)&&String(x[2])===user.id);if(!r)return {ok:true,status:"NOT_FOUND"};if(Number(r[5])<Date.now()&&String(r[3])==="PENDING")return {ok:true,status:"EXPIRED"};return {ok:true,status:String(r[3])};}
function consumeApprovedPasskeyRecovery(user,args){const token=String((args[0]||{}).token||"");if(!/^[A-Za-z0-9_-]{32,128}$/.test(token))throw new Error("Administrator approval is required to add another passkey.");const lock=LockService.getScriptLock();lock.waitLock(10000);try{const sh=recoverySheet_(),last=sh.getLastRow();if(last<2)throw new Error("Approved recovery request not found.");const rows=sh.getRange(2,1,last-1,9).getValues(),i=rows.findIndex(r=>String(r[1])===recoveryHash_(token)&&String(r[2])===user.id);if(i<0)throw new Error("Approved recovery request not found.");const r=rows[i];if(String(r[3])!=="APPROVED"||Number(r[5])<Date.now())throw new Error("Recovery request is not approved or has expired.");sh.getRange(i+2,4).setValue("CONSUMED");return {ok:true,approved:true};}finally{lock.releaseLock();}}
function listPasskeyRecoveryRequests(user){if(!user.isAdmin)throw new Error("Administrator access only.");const sh=recoverySheet_(),last=sh.getLastRow();if(last<2)return {ok:true,requests:[]};const rows=sh.getRange(2,1,last-1,9).getValues();return {ok:true,requests:rows.filter(r=>String(r[3])==="PENDING"&&Number(r[5])>Date.now()).map(r=>({requestId:String(r[0]),studentId:String(r[2]),createdAt:String(r[4]),expiresAt:Number(r[5]),type:String(r[8])}))};}
function inspectPasskeyRecoveryRequest(user,args){if(!user.isAdmin)throw new Error("Administrator access only.");const token=String((args[0]||{}).token||"");if(!/^[A-Za-z0-9_-]{32,128}$/.test(token))throw new Error("Invalid QR recovery token.");const sh=recoverySheet_(),last=sh.getLastRow();if(last<2)throw new Error("Recovery request not found.");const rows=sh.getRange(2,1,last-1,9).getValues(),r=rows.find(x=>String(x[1])===recoveryHash_(token));if(!r||String(r[3])!=="PENDING"||Number(r[5])<Date.now())throw new Error("Recovery request not found, expired or already processed.");return {ok:true,studentId:String(r[2]),createdAt:String(r[4]),expiresAt:Number(r[5]),status:String(r[3])};}
function approvePasskeyRecoveryRequest(user,args){if(!user.isAdmin)throw new Error("Administrator access only.");const token=String((args[0]||{}).token||"");if(!/^[A-Za-z0-9_-]{32,128}$/.test(token))throw new Error("Invalid QR recovery token.");const lock=LockService.getScriptLock();lock.waitLock(10000);try{const sh=recoverySheet_(),last=sh.getLastRow();if(last<2)throw new Error("Recovery request not found.");const rows=sh.getRange(2,1,last-1,9).getValues(),hash=recoveryHash_(token),i=rows.findIndex(r=>String(r[1])===hash);if(i<0)throw new Error("Recovery request not found or token already used.");const r=rows[i];if(String(r[3])!=="PENDING"||Number(r[5])<Date.now())throw new Error("Recovery request expired or already processed.");sh.getRange(i+2,4,1,5).setValues([["APPROVED",r[4],r[5],user.id,new Date().toISOString()]]);return {ok:true,approved:true,studentId:String(r[2])};}finally{lock.releaseLock();}}
function revokePasskey(user,args){const credentialId=String((args[0]||{}).credentialId||"");if(!/^[A-Za-z0-9_-]{20,1024}$/.test(credentialId))throw new Error("Invalid credential ID.");const sh=getPasskeySheet_(),last=sh.getLastRow();if(last<2)throw new Error("Passkey not found.");const rows=sh.getRange(2,1,last-1,PASSKEY_HEADERS.length).getValues(),i=rows.findIndex(r=>String(r[0])===user.id&&String(r[1])===credentialId);if(i<0)throw new Error("Passkey not found for this account.");const lock=LockService.getScriptLock();lock.waitLock(10000);try{sh.deleteRow(i+2);const ws=getPasskeyWrapSheet_(),wl=ws.getLastRow();if(wl>=2){const wr=ws.getRange(2,1,wl-1,7).getValues();for(let n=wr.length-1;n>=0;n--)if(String(wr[n][0])===user.id&&String(wr[n][1])===credentialId)ws.deleteRow(n+2);}}finally{lock.releaseLock();}invalidatePasskeyListCache_(user.id);return {ok:true,revoked:true};}


/**
 * Non-destructive, narrowly scoped repair for the legacy SentNotifications
 * header. It changes only A1 from "Date" to "CreatedAt" when the remaining
 * columns exactly match the known schema. No rows are moved, deleted or rewritten.
 */
function repairSentNotificationsHeader_(user) {
  requireAdmin_(user);
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) throw new Error("Storage repair is busy. Please retry.");
  try {
    const sh = getSheet(SENT_SHEET);
    if (sh.getLastRow() < 1 || sh.getLastColumn() < 4) throw new Error("SentNotifications does not contain the expected four-column header.");
    const actual = sh.getRange(1, 1, 1, 4).getDisplayValues()[0].map(v => String(v || "").trim());
    const expected = ["CreatedAt", "Type", "Recipient", "Status"];
    if (expected.every((v, i) => actual[i] === v)) return { ok: true, repaired: false, message: "SentNotifications header already matches the required schema.", dataRows: Math.max(0, sh.getLastRow() - 1) };
    if (actual[0] !== "Date" || actual[1] !== "Type" || actual[2] !== "Recipient" || actual[3] !== "Status") {
      throw new Error("Safe repair refused: actual header does not match the known legacy Date/Type/Recipient/Status schema.");
    }
    sh.getRange(1, 1).setValue("CreatedAt");
    SpreadsheetApp.flush();
    return { ok: true, repaired: true, message: "Renamed only the A1 header from Date to CreatedAt. Existing notification rows were preserved.", dataRows: Math.max(0, sh.getLastRow() - 1) };
  } finally { lock.releaseLock(); }
}

/**
 * READ-ONLY ADMIN STORAGE DIAGNOSTIC
 * Reports structural metadata only. Never returns record contents,
 * owner IDs, spreadsheet ID, KDF salt value, passkey IDs, or secrets.
 */
function storageDiagnostics(user) {
  requireAdmin_(user);
  const ss = getDatabase();
  const required = {
    EncryptedRecords: RECORD_HEADERS,
    AppMeta: META_HEADERS,
    SentNotifications: ["CreatedAt", "Type", "Recipient", "Status"],
    PasskeyCredentials: PASSKEY_HEADERS
  };
  const sheets = {};
  Object.keys(required).forEach(name => {
    const sh = ss.getSheetByName(name);
    if (!sh) {
      sheets[name] = { exists: false, lastRow: 0, dataRows: 0, headersMatch: false };
      return;
    }
    const lastRow = sh.getLastRow();
    const lastColumn = Math.max(sh.getLastColumn(), required[name].length);
    const actual = lastRow > 0 && lastColumn > 0
      ? sh.getRange(1, 1, 1, lastColumn).getDisplayValues()[0].map(value => String(value || "").trim())
      : [];
    const expected = required[name];
    const headersMatch = expected.length === actual.filter(Boolean).length && expected.every((h, i) => actual[i] === h);
    sheets[name] = {
      exists: true,
      lastRow: lastRow,
      lastColumn: sh.getLastColumn(),
      dataRows: Math.max(0, lastRow - 1),
      headersMatch,
      expectedHeaders: expected,
      actualHeaders: actual.slice(0, Math.min(actual.length, 24))
    };
  });

  let masterPlanRows = 0;
  let recordsByType = {};
  const recordsSheet = ss.getSheetByName(RECORDS_SHEET);
  if (recordsSheet && recordsSheet.getLastRow() > 1) {
    const rows = recordsSheet.getRange(2, 1, recordsSheet.getLastRow() - 1, 7).getValues();
    rows.forEach(row => {
      const type = String(row[3] || "");
      if (type) recordsByType[type] = (recordsByType[type] || 0) + 1;
      if (type === "masterplan") masterPlanRows++;
    });
  }

  // Inspect the default/legacy Sheet1 tab without returning any cell contents.
  // Counts include formulas and non-empty displayed values; no data is modified.
  let sheet1Inspection = { exists: false, lastRow: 0, lastColumn: 0, nonEmptyCells: 0, headerCells: 0 };
  const sheet1 = ss.getSheetByName("Sheet1");
  if (sheet1) {
    const lastRow = sheet1.getLastRow();
    const lastColumn = sheet1.getLastColumn();
    let nonEmptyCells = 0;
    let headerCells = 0;
    if (lastRow > 0 && lastColumn > 0) {
      const values = sheet1.getRange(1, 1, lastRow, lastColumn).getDisplayValues();
      values.forEach((row, rowIndex) => row.forEach(value => {
        if (String(value || "").trim() !== "") {
          nonEmptyCells++;
          if (rowIndex === 0) headerCells++;
        }
      }));
    }
    sheet1Inspection = {
      exists: true,
      lastRow,
      lastColumn,
      nonEmptyCells,
      headerCells
    };
  }

  let kdfSaltConfigured = false;
  let metadataReadable = false;
  try {
    const meta = ss.getSheetByName(META_SHEET);
    if (meta) {
      metadataReadable = true;
      const values = meta.getDataRange().getValues();
      kdfSaltConfigured = values.slice(1).some(r =>
        String(r[0] || "") === "KDF_SALT" && String(r[1] || "").length > 0
      );
    }
  } catch (e) {
    metadataReadable = false;
  }

  return {
    ok: true,
    diagnostic: "READ_ONLY",
    spreadsheetOpened: true,
    spreadsheetTimeZone: ss.getSpreadsheetTimeZone(),
    sheetNames: ss.getSheets().map(s => s.getName()),
    sheets,
    sheet1Inspection,
    encryptedRecordDataRows: sheets[RECORDS_SHEET].dataRows,
    masterPlanRows,
    recordsByType,
    metadataReadable,
    kdfSaltConfigured,
    note: "No record content, owner IDs, spreadsheet ID, KDF salt value, passkey IDs, or secrets are returned."
  };
}



/* ================= TELEGRAM TIMER PANEL REGISTRY =================
 * Keeps one reusable timer-control panel message per configured group.
 * Stored in Script Properties; does not touch student records or encryption.
 */
const TELEGRAM_TIMER_PANEL_PREFIX_ = "TELEGRAM_TIMER_PANEL_";
function getTelegramTimerPanel_(user, args) {
  requireAdmin_(user);
  const chatId = String((args[0] || {}).chatId || "");
  if (!/^-?\d+$/.test(chatId)) throw new Error("Invalid Telegram group ID.");
  const raw = PropertiesService.getScriptProperties().getProperty(TELEGRAM_TIMER_PANEL_PREFIX_ + chatId);
  if (!raw) return { ok: true, messageId: null };
  try {
    const saved = JSON.parse(raw);
    const messageId = Number(saved && saved.messageId);
    return { ok: true, messageId: Number.isSafeInteger(messageId) && messageId > 0 ? messageId : null };
  } catch (e) {
    return { ok: true, messageId: null };
  }
}
function saveTelegramTimerPanel_(user, args) {
  requireAdmin_(user);
  const item = args[0] || {};
  const chatId = String(item.chatId || "");
  const messageId = Number(item.messageId);
  if (!/^-?\d+$/.test(chatId) || !Number.isSafeInteger(messageId) || messageId <= 0) {
    throw new Error("Invalid Telegram timer panel reference.");
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    PropertiesService.getScriptProperties().setProperty(
      TELEGRAM_TIMER_PANEL_PREFIX_ + chatId,
      JSON.stringify({ messageId: messageId, updatedAt: new Date().toISOString() })
    );
    return { ok: true, saved: true, messageId: messageId };
  } finally { lock.releaseLock(); }
}

/* ================= SERVER-CONTROLLED STUDY TIMERS =================
 * One individual timer per Telegram account and one shared group timer.
 * Active state is server-side; completed sessions are logged once.
 */
const TIMER_LOG_SHEET = "StudyTimerSessions";
const TIMER_LOG_HEADERS = ["SessionId","Mode","OwnerId","StartedAt","EndedAt","DurationMs","CreatedAt"];
function timerStateKey_(mode, user) {
  return mode === "shared" ? "STUDY_TIMER_SHARED" : "STUDY_TIMER_INDIVIDUAL_" + user.id;
}
function emptyTimerState_(mode) {
  return { mode: mode, status: "idle", sessionId: "", startedAt: "", segmentStartedAt: 0, accumulatedMs: 0 };
}
function readTimerState_(mode, user) {
  const raw = PropertiesService.getScriptProperties().getProperty(timerStateKey_(mode, user));
  if (!raw) return emptyTimerState_(mode);
  try {
    const state = JSON.parse(raw);
    if (!state || state.mode !== mode || !["idle", "running", "paused"].includes(state.status)) return emptyTimerState_(mode);
    return state;
  } catch (e) { return emptyTimerState_(mode); }
}
function writeTimerState_(mode, user, state) {
  PropertiesService.getScriptProperties().setProperty(timerStateKey_(mode, user), JSON.stringify(state));
}
function timerElapsedMs_(state, nowMs) {
  return Math.max(0, Number(state.accumulatedMs || 0) + (state.status === "running" ? Math.max(0, nowMs - Number(state.segmentStartedAt || nowMs)) : 0));
}
function timerLogSheet_() {
  const ss = getDatabase();
  let sheet = ss.getSheetByName(TIMER_LOG_SHEET);
  if (!sheet) sheet = ss.insertSheet(TIMER_LOG_SHEET);
  // Repair a partially-created or legacy sheet without overwriting existing data.
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, TIMER_LOG_HEADERS.length).setValues([TIMER_LOG_HEADERS]);
  } else {
    const header = sheet.getRange(1, 1, 1, TIMER_LOG_HEADERS.length).getValues()[0];
    if (String(header[0] || "") !== "SessionId") {
      throw new Error("Study timer log has an unexpected header; refusing to write session data.");
    }
    if (header.length < TIMER_LOG_HEADERS.length) {
      sheet.getRange(1, 1, 1, TIMER_LOG_HEADERS.length).setValues([TIMER_LOG_HEADERS]);
    }
  }
  sheet.setFrozenRows(1);
  return sheet;
}
function timerSessionRowExists_(sheet, sessionId) {
  if (!sessionId || sheet.getLastRow() < 2) return false;
  const found = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1)
    .createTextFinder(String(sessionId)).matchEntireCell(true).findNext();
  return !!found;
}
function appendTimerSessionOnce_(state, mode, ownerId, now, durationMs) {
  const sheet = timerLogSheet_();
  const sessionId = String(state.sessionId || "");
  if (!sessionId) throw new Error("Cannot log a study session without a session ID.");
  // ScriptLock is held by studyTimer; checking and appending are one critical section.
  if (timerSessionRowExists_(sheet, sessionId)) return { logged: true, duplicate: true };
  const endedAt = new Date(now).toISOString();
  const row = [sessionId, mode, String(ownerId), state.startedAt, endedAt,
    Math.max(0, Math.floor(Number(durationMs) || 0)), endedAt];
  sheet.getRange(sheet.getLastRow() + 1, 1, 1, TIMER_LOG_HEADERS.length).setValues([row]);
  SpreadsheetApp.flush();
  // Verify persistence before clearing the active timer state.
  if (!timerSessionRowExists_(sheet, sessionId)) {
    throw new Error("Study session was not confirmed in the timer log. The timer remains available to retry End.");
  }
  return { logged: true, duplicate: false };
}
function publicTimerState_(state, nowMs) {
  return { mode: state.mode, status: state.status, sessionId: state.sessionId || "", startedAt: state.startedAt || "", elapsedMs: timerElapsedMs_(state, nowMs), serverNow: new Date(nowMs).toISOString() };
}
/* ================= ADMIN RESET CONTROLS =================
 * Destructive operations require a server-issued, single-use confirmation
 * token bound to the authenticated admin and operation. Tokens expire after
 * five minutes. Authentication, passkeys, KDF_SALT and app configuration
 * are preserved.
 */
const ADMIN_RESET_CONFIRM_PREFIX_ = "ADMIN_RESET_CONFIRM_";
const ADMIN_RESET_AUDIT_SHEET_ = "AdminResetAudit";
const ADMIN_RESET_AUDIT_HEADERS_ = ["Timestamp", "AdminId", "Scope", "Result", "Details"];
const ADMIN_RESET_TOKEN_TTL_MS_ = 5 * 60 * 1000;

function prepareAdminReset_(user, args) {
  requireAdmin_(user);
  const scope = String((args[0] || {}).scope || "");
  if (!["day", "week", "complete", "record"].includes(scope)) throw new Error("Invalid reset scope.");
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const token = Utilities.getUuid().replace(/-/g, "").toLowerCase();
    const pending = { token: token, scope: scope, adminId: String(user.id), expiresAt: Date.now() + ADMIN_RESET_TOKEN_TTL_MS_ };
    PropertiesService.getScriptProperties().setProperty(ADMIN_RESET_CONFIRM_PREFIX_ + String(user.id), JSON.stringify(pending));
    return { ok: true, token: token, scope: scope, expiresInSeconds: Math.floor(ADMIN_RESET_TOKEN_TTL_MS_ / 1000) };
  } finally { lock.releaseLock(); }
}

// Cancellation is bound to the exact token displayed on the confirmation
// message. The same script lock serializes cancellation against confirmation,
// so only one can consume/remove the pending operation.
function cancelAdminReset_(user, args) {
  requireAdmin_(user);
  const request = args[0] || {};
  const token = String(request.token || "");
  if (!/^[a-f0-9]{32}$/.test(token)) throw new Error("Invalid reset cancellation token.");
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const props = PropertiesService.getScriptProperties();
    const key = ADMIN_RESET_CONFIRM_PREFIX_ + String(user.id);
    const raw = props.getProperty(key);
    if (!raw) return { ok: true, cancelled: false, reason: "not_pending" };
    let pending;
    try { pending = JSON.parse(raw); } catch (e) { pending = null; }
    if (!pending || String(pending.adminId) !== String(user.id) || String(pending.token) !== token) {
      return { ok: true, cancelled: false, reason: "not_current_confirmation" };
    }
    if (Number(pending.expiresAt) < Date.now()) {
      props.deleteProperty(key);
      return { ok: true, cancelled: false, reason: "expired" };
    }
    props.deleteProperty(key);
    return { ok: true, cancelled: true, reason: "cancelled" };
  } finally { lock.releaseLock(); }
}

function consumeAdminResetConfirmation_(user, token) {
  requireAdmin_(user);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const props = PropertiesService.getScriptProperties();
    const key = ADMIN_RESET_CONFIRM_PREFIX_ + String(user.id);
    const raw = props.getProperty(key);
    if (!raw) throw new Error("Reset confirmation expired or already used. Start the reset again.");
    let pending;
    try { pending = JSON.parse(raw); } catch (e) { pending = null; }
    if (!pending || String(pending.adminId) !== String(user.id) || String(pending.token) !== String(token || "") || Number(pending.expiresAt) < Date.now()) {
      props.deleteProperty(key);
      throw new Error("Reset confirmation is invalid, expired or already used. Start the reset again.");
    }
    // Consume before performing the destructive action so callback replays cannot repeat it.
    props.deleteProperty(key);
    return String(pending.scope);
  } finally { lock.releaseLock(); }
}

function resetWeekBounds_(now) {
  const today = Utilities.formatDate(now, "Asia/Kolkata", "yyyy-MM-dd");
  const startDate = new Date(today + "T00:00:00+05:30");
  // ISO weekday (Monday=1 ... Sunday=7) explicitly in Asia/Kolkata;
  // do not depend on the Apps Script project's configured timezone.
  const isoWeekday = Number(Utilities.formatDate(startDate, "Asia/Kolkata", "u"));
  const daysSinceMonday = isoWeekday - 1;
  const startMs = startDate.getTime() - daysSinceMonday * 86400000;
  return { startMs: startMs, endMs: startMs + 7 * 86400000 };
}

function appendAdminResetAudit_(user, scope, result) {
  const ss = getDatabase();
  let sheet = ss.getSheetByName(ADMIN_RESET_AUDIT_SHEET_);
  if (!sheet) {
    sheet = ss.insertSheet(ADMIN_RESET_AUDIT_SHEET_);
    sheet.appendRow(ADMIN_RESET_AUDIT_HEADERS_);
    sheet.setFrozenRows(1);
  } else if (sheet.getLastRow() === 0) {
    sheet.appendRow(ADMIN_RESET_AUDIT_HEADERS_);
    sheet.setFrozenRows(1);
  }
  const details = JSON.stringify({ deletedRows: result.deletedRows || {}, deletedSessions: result.deletedSessions || 0, clearedActiveTimers: result.clearedActiveTimers || 0, errors: result.errors || [], partial: result.partial === true });
  sheet.appendRow([new Date().toISOString(), String(user.id), scope, result.ok === false ? "PARTIAL_OR_FAILED" : "SUCCESS", details]);
  return true;
}

function clearWeeklyReportSentMarkers_() {
  const sheet = getSheet(META_SHEET);
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return 0;
  const values = sheet.getRange(2, 1, lastRow - 1, 2).getValues();
  let removed = 0;
  for (let i = values.length - 1; i >= 0; i--) {
    if (String(values[i][0] || "").startsWith("WEEKLY_REPORT_SENT_")) {
      sheet.deleteRow(i + 2);
      removed++;
    }
  }
  return removed;
}

function resetTimerData_(scope) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const now = new Date();
    let startMs = null, endMs = null;
    if (scope === "day") {
      const today = Utilities.formatDate(now, "Asia/Kolkata", "yyyy-MM-dd");
      startMs = new Date(today + "T00:00:00+05:30").getTime();
      endMs = startMs + 86400000;
    } else if (scope === "week") {
      const bounds = resetWeekBounds_(now);
      startMs = bounds.startMs;
      endMs = bounds.endMs;
    } else if (scope !== "complete") {
      throw new Error("Invalid timer reset scope.");
    }
    let deletedSessions = 0;
    const ss = getDatabase();
    const sheet = ss.getSheetByName(TIMER_LOG_SHEET);
    if (sheet && sheet.getLastRow() >= 2) {
      const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, TIMER_LOG_HEADERS.length).getValues();
      for (let i = rows.length - 1; i >= 0; i--) {
        const started = new Date(rows[i][3]).getTime();
        const inScope = scope === "complete" || (Number.isFinite(started) && started >= startMs && started < endMs);
        if (inScope) { sheet.deleteRow(i + 2); deletedSessions++; }
      }
    }
    const props = PropertiesService.getScriptProperties();
    const allProps = props.getProperties();
    let clearedActive = 0;
    Object.keys(allProps).forEach(function(key) {
      if (key !== "STUDY_TIMER_SHARED" && !key.startsWith("STUDY_TIMER_INDIVIDUAL_")) return;
      let state = {};
      try { state = JSON.parse(allProps[key] || "{}"); } catch (e) {}
      const started = new Date(state.startedAt || "").getTime();
      const inScope = scope === "complete" || (Number.isFinite(started) && started >= startMs && started < endMs);
      if (inScope) { props.deleteProperty(key); clearedActive++; }
    });
    return { ok: true, scope: scope, deletedSessions: deletedSessions, clearedActiveTimers: clearedActive };
  } finally { lock.releaseLock(); }
}

function adminRecordReset_(user) {
  requireAdmin_(user);
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  const result = { ok: false, scope: "record", deletedRows: {}, errors: [], authenticationPreserved: true };
  try {
    const ss = getDatabase();
    const targets = [RECORDS_SHEET, TIMER_LOG_SHEET, WEEKLY_REPORT_SHEET, SENT_SHEET, TELEGRAM_CHECKLIST_SHEET];
    // Preflight all present platform sheets before making the first destructive change.
    const sheets = {};
    targets.forEach(name => {
      const sheet = ss.getSheetByName(name);
      if (!sheet && (name === RECORDS_SHEET || name === TIMER_LOG_SHEET)) throw new Error("Required reset sheet is missing: " + name);
      sheets[name] = sheet;
    });
    targets.forEach(name => {
      const sheet = sheets[name];
      try {
        if (!sheet) { result.deletedRows[name] = 0; return; }
        const last = sheet.getLastRow();
        if (last < 2) { result.deletedRows[name] = 0; return; }
        const count = last - 1;
        sheet.deleteRows(2, count);
        result.deletedRows[name] = count;
      } catch (error) {
        result.deletedRows[name] = result.deletedRows[name] || 0;
        result.errors.push(name + ": " + String(error && error.message || error));
      }
    });
    try {
      const props = PropertiesService.getScriptProperties(), allProps = props.getProperties();
      Object.keys(allProps).forEach(key => {
        if (key === "STUDY_TIMER_SHARED" || key.startsWith("STUDY_TIMER_INDIVIDUAL_")) {
          try { props.deleteProperty(key); }
          catch (error) { result.errors.push("Timer property " + key + ": " + String(error && error.message || error)); }
        }
      });
    } catch (error) { result.errors.push("Timer properties: " + String(error && error.message || error)); }
    try { result.deletedRows.weeklyReportSentMarkers = clearWeeklyReportSentMarkers_(); }
    catch (error) { result.errors.push("Weekly report markers: " + String(error && error.message || error)); }
    try { result.calendarReset = googleCalendarHardReset_(); if (!result.calendarReset.ok) result.errors.push.apply(result.errors, result.calendarReset.errors); }
    catch (error) { result.errors.push("Calendar reset: " + String(error && error.message || error)); }
    result.ok = result.errors.length === 0;
    result.partial = !result.ok;
    return result;
  } finally { lock.releaseLock(); }
}

function adminReset(user, args) {
  requireAdmin_(user);
  const request = args[0] || {};
  const scope = consumeAdminResetConfirmation_(user, request.token);
  let result;
  try {
    if (scope === "record") result = adminRecordReset_(user);
    else result = resetTimerData_(scope);
  } catch (operationError) {
    result = { ok: false, partial: true, errors: [String(operationError && operationError.message || operationError)], deletedRows: {}, deletedSessions: 0, clearedActiveTimers: 0 };
  }
  let auditLogged = false;
  try { auditLogged = appendAdminResetAudit_(user, scope, result); }
  catch (auditError) { console.error("Admin reset result could not be audited: " + auditError.message); result.errors = (result.errors || []).concat("Audit logging failed: " + auditError.message); result.ok = false; result.partial = true; }
  result.scope = scope;
  result.auditLogged = auditLogged;
  if (!auditLogged) result.auditWarning = "Reset result could not be written to the audit sheet.";
  return result;
}

function studyTimer(user, args) {
  const request = args[0] || {};
  const mode = String(request.mode || "individual");
  const action = String(request.action || "state");
  if (!["individual", "shared"].includes(mode)) throw new Error("Invalid timer mode.");
  if (!["state", "start", "pause", "resume", "stop"].includes(action)) throw new Error("Invalid timer action.");
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const now = Date.now();
    let state = readTimerState_(mode, user);
    const previousState = JSON.parse(JSON.stringify(state));
    let changed = false;
    let logged = false;
    let duplicateLog = false;
    let previousElapsedMs = 0;
    if (action === "start") {
      if (state.status === "idle") {
        state = { mode, status: "running", sessionId: Utilities.getUuid(), startedAt: new Date(now).toISOString(), segmentStartedAt: now, accumulatedMs: 0 };
        writeTimerState_(mode, user, state);
        changed = true;
      }
    } else if (action === "pause") {
      if (state.status === "running") {
        state.accumulatedMs = timerElapsedMs_(state, now);
        state.status = "paused"; state.segmentStartedAt = 0;
        writeTimerState_(mode, user, state);
        changed = true;
      }
    } else if (action === "resume") {
      if (state.status === "paused") {
        state.status = "running";
        state.segmentStartedAt = now;
        writeTimerState_(mode, user, state);
        changed = true;
      }
    } else if (action === "stop") {
      if (state.status !== "idle") {
        previousElapsedMs = timerElapsedMs_(state, now);
        const logResult = appendTimerSessionOnce_(state, mode, mode === "individual" ? user.id : "SHARED", now, previousElapsedMs);
        logged = logResult.logged;
        duplicateLog = logResult.duplicate;
        // Only clear active state after the sheet confirms the session exists.
        state = emptyTimerState_(mode);
        writeTimerState_(mode, user, state);
        changed = true;
      }
    }
    return {
      ok: true,
      timer: publicTimerState_(state, now),
      transition: { changed, action, previousStatus: previousState.status, previousElapsedMs, logged, duplicateLog },
      controls: "Any authenticated student may control the shared timer; individual timers are account-specific."
    };
  } finally { lock.releaseLock(); }
}

function weeklyReportSheet_() {
  const ss = getDatabase();
  let sheet = ss.getSheetByName(WEEKLY_REPORT_SHEET);
  if (!sheet) {
    sheet = ss.insertSheet(WEEKLY_REPORT_SHEET);
    sheet.appendRow(WEEKLY_REPORT_HEADERS);
    sheet.setFrozenRows(1);
  }
  return sheet;
}
function validateWeeklySnapshot_(user, raw) {
  const s = raw || {};
  const weekStart = String(s.weekStart || "");
  const weekEnd = String(s.weekEnd || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(weekStart) || !/^\d{4}-\d{2}-\d{2}$/.test(weekEnd) || weekEnd < weekStart) {
    throw new Error("Invalid weekly report date range.");
  }
  const numericKeys = [
    "studyDays","progressEntries","topicsCovered","mcqAttempted","mcqCorrect","mcqWrong",
    "gsMocks","avgGsScore","csatEntries","csatMocks","pyqEntries","revisionEntries",
    "errorsLogged","mriTests","avgMriScore","individualTimerMs","sharedTimerMs"
  ];
  const clean = { weekStart: weekStart, weekEnd: weekEnd, studentName: String(user.name || user.username || "Student").slice(0,80), checklistDataAvailable: s.checklistDataAvailable !== false };
  numericKeys.forEach(function(key) {
    const value = Number(s[key] || 0);
    if (!Number.isFinite(value) || value < 0 || value > 1000000000000) throw new Error("Invalid weekly report metric: " + key);
    clean[key] = value;
  });
  clean.weakSubjects = Array.isArray(s.weakSubjects) ? s.weakSubjects.slice(0,5).map(function(item) {
    return {
      subject: String(item && item.subject || "Other").slice(0,60),
      accuracy: Math.max(0, Math.min(100, Number(item && item.accuracy || 0))),
      attempted: Math.max(0, Number(item && item.attempted || 0))
    };
  }) : [];
  clean.focusSubjects = Array.isArray(s.focusSubjects) ? s.focusSubjects.slice(0,5).map(function(x) { return String(x || "").slice(0,60); }) : [];
  return clean;
}
function saveWeeklyReportSnapshot(user, args) {
  const snapshot = validateWeeklySnapshot_(user, args[0]);
  const sheet = weeklyReportSheet_();
  const values = sheet.getDataRange().getValues();
  const now = new Date().toISOString();
  const matches = [];
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][0]) === snapshot.weekStart && String(values[i][2]) === String(user.id)) matches.push(i + 1);
  }
  const row = [snapshot.weekStart, snapshot.weekEnd, String(user.id), snapshot.studentName, JSON.stringify(snapshot), now];
  if (matches.length) {
    // Update one authoritative row, then remove only duplicate snapshots for this
    // exact student/week key. Other weeks and students are untouched.
    const keep = matches[matches.length - 1];
    sheet.getRange(keep, 1, 1, row.length).setValues([row]);
    matches.slice(0, -1).sort((a,b) => b-a).forEach(r => sheet.deleteRow(r));
  } else sheet.appendRow(row);
  SpreadsheetApp.flush();
  return { ok: true, snapshot: snapshot, updatedAt: now, deduplicatedRows: Math.max(0,matches.length-1) };
}
function getWeeklyReports_() {
  const sheet = weeklyReportSheet_();
  const values = sheet.getDataRange().getValues();
  const reports = [];
  for (let i = 1; i < values.length; i++) {
    try {
      const snapshot = JSON.parse(String(values[i][4] || "{}"));
      reports.push({
        weekStart: String(values[i][0]), weekEnd: String(values[i][1]),
        studentId: String(values[i][2]), studentName: String(values[i][3]),
        snapshot: snapshot, updatedAt: String(values[i][5] || "")
      });
    } catch (e) {}
  }
  reports.sort(function(a,b) { return String(b.weekStart).localeCompare(String(a.weekStart)) || String(a.studentId).localeCompare(String(b.studentId)); });
  return reports;
}
function getWeeklyReportsForStudent_(user) {
  // Weekly reports are private on the website, matching the existing private-record model.
  return getWeeklyReports_().filter(function(item) {
    return String(item.studentId) === String(user.id);
  }).slice(0, 8);
}
function getTimerHistory(user, args) {
  const request = args[0] || {};
  const limit = Math.max(1, Math.min(100, Number(request.limit) || 30));
  const sheet = getDatabase().getSheetByName(TIMER_LOG_SHEET);
  const sessions = [];
  if (sheet && sheet.getLastRow() >= 2) {
    const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, TIMER_LOG_HEADERS.length).getValues();
    rows.forEach(function(row) {
      const mode = String(row[1] || ""), owner = String(row[2] || "");
      // Individual records are private; shared sessions are visible to both approved students.
      if (mode === "individual" && owner !== String(user.id)) return;
      if (mode !== "individual" && mode !== "shared") return;
      const startedAt = row[3] instanceof Date ? row[3].toISOString() : String(row[3] || "");
      const endedAt = row[4] instanceof Date ? row[4].toISOString() : String(row[4] || "");
      const durationMs = Math.max(0, Number(row[5]) || 0);
      if (!startedAt || !Number.isFinite(new Date(startedAt).getTime())) return;
      sessions.push({ sessionId: String(row[0] || ""), mode: mode, startedAt: startedAt,
        endedAt: endedAt, durationMs: durationMs, durationMinutes: Math.round(durationMs / 60000) });
    });
  }
  sessions.sort(function(a,b) { return String(b.startedAt).localeCompare(String(a.startedAt)); });
  const recent = sessions.slice(0, limit);
  const now = Date.now();
  const dayStart = new Date(Utilities.formatDate(new Date(now), "Asia/Kolkata", "yyyy-MM-dd") + "T00:00:00+05:30").getTime();
  const weekStart = dayStart - 6 * 86400000;
  const monthStart = dayStart - 29 * 86400000;
  const totals = { todayMs: 0, last7DaysMs: 0, last30DaysMs: 0, individualMs: 0, sharedMs: 0 };
  sessions.forEach(function(item) {
    const started = new Date(item.startedAt).getTime();
    if (started >= dayStart && started <= now) totals.todayMs += item.durationMs;
    if (started >= weekStart && started <= now) totals.last7DaysMs += item.durationMs;
    if (started >= monthStart && started <= now) totals.last30DaysMs += item.durationMs;
    if (item.mode === "individual") totals.individualMs += item.durationMs;
    else totals.sharedMs += item.durationMs;
  });
  return { ok: true, sessions: recent, totals: totals, totalSessions: sessions.length, timezone: "Asia/Kolkata" };
}

function getWeeklyTimerSummary(user, args) {
  const request = args[0] || {};
  const start = String(request.weekStart || "");
  const end = String(request.weekEnd || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(end)) throw new Error("Invalid timer report date range.");
  const sheet = getDatabase().getSheetByName(TIMER_LOG_SHEET);
  let individualMs = 0, sharedMs = 0;
  if (sheet && sheet.getLastRow() >= 2) {
    const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 7).getValues();
    const startMs = new Date(start + "T00:00:00+05:30").getTime();
    const endMs = new Date(end + "T23:59:59.999+05:30").getTime();
    rows.forEach(function(row) {
      const mode = String(row[1] || ""), owner = String(row[2] || "");
      const started = new Date(row[3]).getTime();
      if (!Number.isFinite(started) || started < startMs || started > endMs) return;
      const duration = Math.max(0, Number(row[5] || 0));
      if (mode === "individual" && owner === String(user.id)) individualMs += duration;
      if (mode === "shared") sharedMs += duration;
    });
  }
  return { ok: true, individualTimerMs: individualMs, sharedTimerMs: sharedMs };
}
function weeklyReportSent_(weekStart) {
  return String(getMeta("WEEKLY_REPORT_SENT_" + String(weekStart)) || "") === "sent";
}
function markWeeklyReportSent_(weekStart) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(weekStart || ""))) throw new Error("Invalid report week.");
  setMeta("WEEKLY_REPORT_SENT_" + weekStart, "sent");
  return { ok: true };
}


function authorizeCalendarApp_() {
  const calendars = CalendarApp.getAllCalendars();
  Logger.log("CalendarApp authorised. Visible calendars: " + calendars.length);
  return { ok: true, visibleCalendars: calendars.length };
}
function googleCalendarStudentsSheet_() {
  const ss=getDatabase();let sheet=ss.getSheetByName(GOOGLE_CALENDAR_STUDENTS_SHEET);
  if(!sheet){sheet=ss.insertSheet(GOOGLE_CALENDAR_STUDENTS_SHEET);sheet.appendRow(["StudentId","GoogleEmail","PersonalCalendarId","UpdatedAt"]);sheet.setFrozenRows(1);}
  return sheet;
}
function googleCalendarStudentRow_(userId) {
  const sheet=googleCalendarStudentsSheet_(),rows=sheet.getDataRange().getValues();
  for(let i=1;i<rows.length;i++)if(String(rows[i][0])===String(userId))return {sheet,row:i+1,email:String(rows[i][1]||""),calendarId:String(rows[i][2]||"")};
  return {sheet,row:0,email:"",calendarId:""};
}
function validGoogleEmail_(email) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email||"")); }
function withCalendarLock_(fn) {
  const lock=LockService.getScriptLock();lock.waitLock(30000);
  try{return fn();}finally{lock.releaseLock();}
}
function googleCalendarGetOrCreateShared_() {
  return withCalendarLock_(function(){
    const props=PropertiesService.getScriptProperties();let id=props.getProperty(GOOGLE_CALENDAR_SHARED_PROPERTY);
    let calendar=id?CalendarApp.getCalendarById(id):null;
    if(!calendar){calendar=CalendarApp.createCalendar("UPSC CSE · Shared 108-Day Plan",{summary:"Shared UPSC CSE 108-day study plan for both students",timeZone:"Asia/Kolkata"});props.setProperty(GOOGLE_CALENDAR_SHARED_PROPERTY,calendar.getId());}
    return calendar;
  });
}
function googleCalendarGetOrCreatePersonal_(user) {
  return withCalendarLock_(function() {
    const record = googleCalendarStudentRow_(user.id);
    let calendar = record.calendarId ? CalendarApp.getCalendarById(record.calendarId) : null;
    if (!calendar) {
      calendar = CalendarApp.createCalendar("UPSC CSE · Personal · " + (user.name || user.id), {
        description: "Personal UPSC preparation calendar",
        timeZone: "Asia/Kolkata"
      });
    }
    const values = [String(user.id), record.email || "", calendar.getId(), new Date().toISOString()];
    if (record.row) record.sheet.getRange(record.row, 1, 1, 4).setValues([values]);
    else record.sheet.appendRow(values);
    // CalendarApp Calendar objects do not expose addViewer/removeAccess ACL methods.
    // Sharing is managed through Google Calendar's sharing UI; do not claim ACL changes here.
    return calendar;
  });
}
function googleCalendarSetEmail_(user, args) {
  const email = String(args[0] && args[0].email || "").trim().toLowerCase();
  if (!validGoogleEmail_(email)) throw new Error("Enter a valid Google account email address.");

  // Create/read the shared calendar before taking the registration lock.
  // googleCalendarGetOrCreateShared_ acquires the same ScriptLock internally;
  // calling it from inside withCalendarLock_ deadlocks (or times out).
  const shared = googleCalendarGetOrCreateShared_();
  return withCalendarLock_(function() {
    const record = googleCalendarStudentRow_(user.id);
    const registrations = googleCalendarStudentsSheet_().getDataRange().getValues();
    if (registrations.slice(1).some(function(row) {
      return String(row[0]) !== String(user.id) &&
        String(row[1] || "").trim().toLowerCase() === email;
    })) {
      throw new Error("That Google email is already assigned to the other student. Each student must use a separate Google account.");
    }

    let personal = record.calendarId ? CalendarApp.getCalendarById(record.calendarId) : null;
    if (!personal) {
      personal = CalendarApp.createCalendar("UPSC CSE · Personal · " + (user.name || user.id), {
        description: "Personal UPSC preparation calendar",
        timeZone: "Asia/Kolkata"
      });
    }

    const sheet = googleCalendarStudentsSheet_();
    const values = [String(user.id), email, personal.getId(), new Date().toISOString()];
    if (record.row) sheet.getRange(record.row, 1, 1, 4).setValues([values]);
    else sheet.appendRow(values);

    return {
      ok: true,
      connected: true,
      email: email,
      sharedCalendarName: shared.getName(),
      personalCalendarName: personal.getName(),
      sharing: "manual",
      message: "Google account registered. Share the shared study calendar with both students and each personal calendar only with its owner using Google Calendar settings. This script does not modify calendar permissions."
    };
  });
}

/**
 * Read-only calendar availability check.
 * CalendarApp can retrieve calendars the deployment owner can access, but its
 * Calendar object does not expose calendar-level addViewer/removeAccess ACL methods.
 * This function verifies calendar existence/access only; it does not claim to verify
 * that the registered recipient has accepted or received sharing permissions.
 */
function googleCalendarEnsureStudentAccess_(user, record) {
  if (!record || !record.email || !validGoogleEmail_(record.email)) {
    throw new Error("A valid registered Google account email is required.");
  }
  const personal = record.calendarId ? CalendarApp.getCalendarById(record.calendarId) : null;
  if (!personal) throw new Error("The student's personal calendar is unavailable. Contact the administrator.");
  const shared = googleCalendarGetOrCreateShared_();
  return {
    personalCalendarName: personal.getName(),
    sharedCalendarName: shared.getName(),
    personalCalendarAccessibleToDeployment: true,
    sharedCalendarAccessibleToDeployment: true,
    sharing: "manual",
    message: "Both calendars are accessible to the deployment owner. Recipient sharing permissions must be managed and verified in Google Calendar settings."
  };
}

function googleCalendarStatus_(user) {
  let record = googleCalendarStudentRow_(user.id);
  if (record.email && (!record.calendarId || !CalendarApp.getCalendarById(record.calendarId))) {
    googleCalendarGetOrCreatePersonal_(user);
    googleCalendarGetOrCreateShared_();
    record = googleCalendarStudentRow_(user.id);
  }
  const connected = !!record.email && !!record.calendarId;
  const syncLock = googleCalendarSyncLockStatus_(user);
  if (!connected) {
    return {
      ok: true,
      syncLock: syncLock,
      connected: false,
      emailRegistered: !!record.email,
      sharedCalendarReady: !!PropertiesService.getScriptProperties().getProperty(GOOGLE_CALENDAR_SHARED_PROPERTY),
      personalCalendarReady: !!record.calendarId,
      sharing: "not_checked",
      message: "Register your Google account email before checking calendar availability."
    };
  }

  const access = googleCalendarEnsureStudentAccess_(user, record);
  return {
    ok: true,
    syncLock: syncLock,
    connected: true,
    emailRegistered: true,
    sharedCalendarReady: true,
    personalCalendarReady: true,
    sharing: "manual",
    sharingVerified: false,
    calendarAccess: access,
    message: "Calendar objects are accessible to the deployment owner. Student sharing is managed separately in Google Calendar settings and is not verified by this status check."
  };
}

/**
 * READ-ONLY GOOGLE CALENDAR DIAGNOSTICS
 * Admin-only. Does not change registrations, calendars, events, or permissions.
 * Does not return student emails, calendar IDs, spreadsheet IDs, or secrets.
 */
function googleCalendarDiagnostics_() {
  const result = {
    ok: true,
    diagnostic: "READ_ONLY",
    scriptTimeZone: Session.getScriptTimeZone(),
    calendarPermission: false,
    spreadsheetReadable: false,
    studentsSheet: { exists: false, rows: 0, registered: 0 },
    sharedCalendar: { configured: false, accessible: false, name: "" },
    students: []
  };

  try {
    const calendars = CalendarApp.getAllCalendars();
    result.calendarPermission = true;
    result.visibleCalendars = calendars.length;
  } catch (error) {
    result.calendarPermission = false;
    result.calendarPermissionError = String(error && error.message || error);
  }

  try {
    const ss = getDatabase();
    result.spreadsheetReadable = true;
    const sheet = ss.getSheetByName(GOOGLE_CALENDAR_STUDENTS_SHEET);
    result.studentsSheet.exists = !!sheet;
    if (sheet && sheet.getLastRow() > 1) {
      const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 4).getValues();
      result.studentsSheet.rows = rows.length;
      rows.forEach(function(row) {
        const studentId = String(row[0] || "");
        const email = String(row[1] || "").trim();
        const calendarId = String(row[2] || "");
        if (!studentId) return;
        const item = {
          studentConfigured: !!email,
          personalCalendarIdSaved: !!calendarId,
          personalCalendarAccessible: false
        };
        if (email) result.studentsSheet.registered++;
        if (calendarId) {
          try {
            const personal = CalendarApp.getCalendarById(calendarId);
            item.personalCalendarAccessible = !!personal;
            if (personal) item.personalCalendarName = personal.getName();
          } catch (error) {
            item.personalCalendarError = String(error && error.message || error);
          }
        }
        result.students.push(item);
      });
    }
  } catch (error) {
    result.spreadsheetError = String(error && error.message || error);
  }

  try {
    const sharedId = PropertiesService.getScriptProperties().getProperty(GOOGLE_CALENDAR_SHARED_PROPERTY);
    result.sharedCalendar.configured = !!sharedId;
    if (sharedId) {
      const shared = CalendarApp.getCalendarById(sharedId);
      result.sharedCalendar.accessible = !!shared;
      if (shared) result.sharedCalendar.name = shared.getName();
    }
  } catch (error) {
    result.sharedCalendar.error = String(error && error.message || error);
  }
  return result;
}

function googleCalendarDate_(dateText) {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(String(dateText||"")))throw new Error("Invalid calendar date.");
  const d=new Date(String(dateText)+"T12:00:00+05:30");
  if(isNaN(d.getTime())||Utilities.formatDate(d,"Asia/Kolkata","yyyy-MM-dd")!==dateText)throw new Error("Invalid calendar date.");
  return d;
}
function googleCalendarValidateShared_(item) {
  const key=String(item.sourceKey||""),date=String(item.date||"");
  const dayMatch=key.match(/^plan108-(\d{1,3})-(study|checkpoint|csat)$/);
  if(dayMatch){
    const day=Number(dayMatch[1]);
    if(day<1||day>366)throw new Error("Invalid shared plan day. The supported plan length is 1–366 days.");
    // The encrypted master-plan payload is not decrypted in this backend. The
    // authenticated frontend supplies the approved plan date; date syntax and
    // ownership are still validated before this branch is reached.
    return;
  }

  // Scheduled mock checkpoints and their one-day-prior reminders are approved
  // shared calendar events. Keep the date list aligned with the frontend schedule.
  const gsDates=["2027-04-15","2027-04-18","2027-04-21","2027-04-24","2027-04-27","2027-04-30","2027-05-03","2027-05-06","2027-05-09","2027-05-12","2027-05-15","2027-05-18"];
  const csatDates=["2027-04-19","2027-04-25","2027-05-01","2027-05-07","2027-05-13","2027-05-19"];
  const mockPatterns=[
    {regex:/^scheduled-gs-mock-(\d{1,2})$/,dates:gsDates},
    {regex:/^scheduled-gs-mock-reminder-(\d{1,2})$/,dates:gsDates,reminder:true},
    {regex:/^scheduled-csat-mock-(\d{1,2})$/,dates:csatDates},
    {regex:/^scheduled-csat-mock-reminder-(\d{1,2})$/,dates:csatDates,reminder:true}
  ];
  for(let i=0;i<mockPatterns.length;i++){
    const rule=mockPatterns[i],match=key.match(rule.regex);
    if(!match)continue;
    const index=Number(match[1])-1;
    if(index<0||index>=rule.dates.length)throw new Error("Invalid scheduled mock checkpoint.");
    let expected=rule.dates[index];
    if(rule.reminder){
      const d=new Date(expected+"T00:00:00Z");
      d.setUTCDate(d.getUTCDate()-1);
      expected=d.toISOString().slice(0,10);
    }
    if(date!==expected)throw new Error("Scheduled mock checkpoint date does not match the approved mock schedule.");
    return;
  }

  // Important dates are authored in the shared, administrator-managed master plan.
  // The encrypted master plan is intentionally not decrypted by this backend;
  // require that a shared master-plan record exists and constrain the source key.
  const importantMatch=key.match(/^prelims-important-([A-Za-z0-9_-]{1,120})$/);
  if(importantMatch){
    const rows=getRecordRows();
    const hasSharedMasterPlan=rows.some(row=>String(row[3]||"")==="masterplan");
    if(!hasSharedMasterPlan)throw new Error("No approved shared master plan exists for this important-date checkpoint.");
    return;
  }

  throw new Error("This event is not an approved shared calendar checkpoint.");
}
function googleCalendarEventRegistry_() {
  const ss=getDatabase();let sheet=ss.getSheetByName(GOOGLE_CALENDAR_EVENT_REGISTRY_SHEET);
  const headers=["CalendarId","ScopeOwner","SourceKey","EventId","Marker","UpdatedAt","SyncId"];
  if(!sheet){sheet=ss.insertSheet(GOOGLE_CALENDAR_EVENT_REGISTRY_SHEET);sheet.getRange(1,1,1,headers.length).setValues([headers]);sheet.setFrozenRows(1);}
  else {
    if(sheet.getMaxColumns()<headers.length)sheet.insertColumnsAfter(sheet.getMaxColumns(),headers.length-sheet.getMaxColumns());
    const current=sheet.getRange(1,1,1,headers.length).getValues()[0];
    headers.forEach((header,index)=>{if(!String(current[index]||"").trim())sheet.getRange(1,index+1).setValue(header);});
  }
  return sheet;
}
function googleCalendarCreateBatchContext_() {
  const registry=googleCalendarEventRegistry_();
  const rows=registry.getDataRange().getValues();
  const index={};
  for(let i=1;i<rows.length;i++){
    const key=[rows[i][0],rows[i][1],rows[i][2]].map(String).join("\u001f");
    if(!index[key])index[key]=i+1;
  }
  return {registry:registry,rows:rows,index:index,dayEvents:{},pendingUpdates:{},pendingAppends:[]};
}
function googleCalendarUpsertAllDay_(calendar,item,identity,syncId,context) {
  const date=googleCalendarDate_(item.date),ctx=context||googleCalendarCreateBatchContext_();
  const key=Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,String(identity)+":"+String(item.sourceKey))).replace(/=+$/g,"");
  const marker="UPSC_APP_KEY:"+key,calendarId=calendar.getId();
  const registryKey=[calendarId,String(identity),String(item.sourceKey)].join("\u001f");
  const row=Number(ctx.index[registryKey]||0);let event=null;
  if(row){const saved=ctx.rows[row-1];try{event=calendar.getEventById(String(saved[3]));}catch(e){event=null;}}
  const dayKey=calendarId+":"+item.date;
  if(!ctx.dayEvents[dayKey])ctx.dayEvents[dayKey]=calendar.getEventsForDay(date);
  const dayEvents=ctx.dayEvents[dayKey];
  if(event){
    event.setTitle(String(item.summary||"UPSC study event"));
    event.setDescription((String(item.description||"")+"\n\n"+marker).trim());
    event.setAllDayDate(date);
  } else {
    const matches=dayEvents.filter(e=>String(e.getDescription()||"").split("\n").includes(marker));
    if(matches.length){event=matches[0];event.setTitle(String(item.summary||"UPSC study event"));event.setDescription((String(item.description||"")+"\n\n"+marker).trim());matches.slice(1).forEach(e=>e.deleteEvent());}
    else {event=calendar.createAllDayEvent(String(item.summary||"UPSC study event"),date,{description:(String(item.description||"")+"\n\n"+marker).trim()});dayEvents.push(event);}
  }
  const values=[calendarId,String(identity),String(item.sourceKey),event.getId(),marker,new Date().toISOString(),String(syncId||"")];
  if(row){ctx.pendingUpdates[row]=values;ctx.rows[row-1]=values;}
  else {ctx.pendingAppends.push(values);ctx.rows.push(values);ctx.index[registryKey]=ctx.rows.length;}
  return marker;
}
function googleCalendarFlushBatchContext_(context) {
  const rows=Object.keys(context.pendingUpdates).map(Number).sort((a,b)=>a-b);
  let i=0;
  while(i<rows.length){
    const start=rows[i],values=[context.pendingUpdates[start]];let end=start;i++;
    while(i<rows.length&&rows[i]===end+1){end=rows[i];values.push(context.pendingUpdates[end]);i++;}
    context.registry.getRange(start,1,values.length,7).setValues(values);
  }
  if(context.pendingAppends.length){
    const start=context.registry.getLastRow()+1;
    context.registry.getRange(start,1,context.pendingAppends.length,7).setValues(context.pendingAppends);
  }
}

function googleCalendarRemoveStale_(calendar,identity,activeMarkers) {
  const registry=googleCalendarEventRegistry_(),rows=registry.getDataRange().getValues(),calendarId=calendar.getId();
  const removeRows=[];let removed=0;
  for(let i=1;i<rows.length;i++){
    if(String(rows[i][0])!==calendarId||String(rows[i][1])!==String(identity))continue;
    const marker=String(rows[i][4]||"");if(activeMarkers.has(marker))continue;
    let event=null;try{event=calendar.getEventById(String(rows[i][3]));}catch(e){}
    if(event&&String(event.getDescription()||"").split("\n").includes(marker)){event.deleteEvent();removed++;}
    removeRows.push(i+1);
  }
  // Delete registry rows bottom-up; unrelated calendar events are never searched or deleted.
  removeRows.sort((a,b)=>b-a).forEach(row=>registry.deleteRow(row));
  return removed;
}



const GOOGLE_CALENDAR_SYNC_LOCK_PROPERTY = "GOOGLE_CALENDAR_SHARED_SYNC_LOCK";
const GOOGLE_CALENDAR_SYNC_LOCK_TTL_MS = 15 * 60 * 1000;
function googleCalendarSyncLockRead_() {
  const raw=PropertiesService.getScriptProperties().getProperty(GOOGLE_CALENDAR_SYNC_LOCK_PROPERTY);
  if(!raw)return null;
  try { const v=JSON.parse(raw); if(!v||!v.ownerId||!v.syncId||!v.expiresAt)return null; return v; } catch(e) { return null; }
}
function googleCalendarSyncLockClaim_(user,syncId,totalBatches) {
  const guard=LockService.getScriptLock();
  if(!guard.tryLock(5000))throw new Error("Calendar sync is busy. Please retry in a few seconds.");
  try {
    const props=PropertiesService.getScriptProperties(),now=Date.now(),current=googleCalendarSyncLockRead_();
    if(current&&Number(current.expiresAt)>now) {
      const sameOwner=String(current.ownerId)===String(user.id)&&String(current.syncId)===String(syncId)&&Number(current.totalBatches)===Number(totalBatches);
      if(!sameOwner) {
        const seconds=Math.max(1,Math.ceil((Number(current.expiresAt)-now)/1000));
        throw new Error("Shared Google Calendar is currently being synchronized by another student. Please wait; the other student's sync has priority. Estimated lock expiry: "+seconds+" seconds.");
      }
    }
    props.setProperty(GOOGLE_CALENDAR_SYNC_LOCK_PROPERTY,JSON.stringify({
      ownerId:String(user.id),ownerLabel:"another student",syncId:String(syncId),totalBatches:Number(totalBatches),
      startedAt:current&&current.ownerId===String(user.id)&&current.syncId===String(syncId)?current.startedAt:now,
      expiresAt:now+GOOGLE_CALENDAR_SYNC_LOCK_TTL_MS
    }));
  } finally { guard.releaseLock(); }
}
// Caller must already hold the Apps Script lock. This avoids nested LockService acquisition.
function googleCalendarSyncLockRequireOwnerLocked_(user,syncId,totalBatches) {
  const props=PropertiesService.getScriptProperties(),current=googleCalendarSyncLockRead_(),now=Date.now();
  if(!current||Number(current.expiresAt)<=now||String(current.ownerId)!==String(user.id)||String(current.syncId)!==String(syncId)||Number(current.totalBatches)!==Number(totalBatches)) {
    throw new Error("Your shared calendar sync lock expired or belongs to another session. Start a new sync; no stale events were deleted.");
  }
  current.expiresAt=now+GOOGLE_CALENDAR_SYNC_LOCK_TTL_MS;
  props.setProperty(GOOGLE_CALENDAR_SYNC_LOCK_PROPERTY,JSON.stringify(current));
  return current;
}
function googleCalendarSyncLockRequireOwner_(user,syncId,totalBatches) {
  const guard=LockService.getScriptLock();
  if(!guard.tryLock(5000))throw new Error("Calendar sync is busy. Please retry in a few seconds.");
  try { return googleCalendarSyncLockRequireOwnerLocked_(user,syncId,totalBatches); }
  finally { guard.releaseLock(); }
}
function googleCalendarSyncLockRelease_(user,syncId) {
  const guard=LockService.getScriptLock();
  if(!guard.tryLock(5000))throw new Error("Could not release calendar sync lock yet. Retry finalization.");
  try {
    const props=PropertiesService.getScriptProperties(),current=googleCalendarSyncLockRead_();
    if(current&&String(current.ownerId)===String(user.id)&&String(current.syncId)===String(syncId))props.deleteProperty(GOOGLE_CALENDAR_SYNC_LOCK_PROPERTY);
  } finally { guard.releaseLock(); }
}
function googleCalendarAbortSync_(user,args) {
  const payload=args[0]||{},syncId=String(payload.syncId||"").trim();
  if(!/^[A-Za-z0-9_-]{12,100}$/.test(syncId))throw new Error("Invalid calendar sync cancellation request.");
  const guard=LockService.getScriptLock();
  if(!guard.tryLock(5000))throw new Error("Calendar sync is busy; cancellation could not be confirmed. The lock will expire automatically.");
  try {
    const props=PropertiesService.getScriptProperties(),current=googleCalendarSyncLockRead_();
    if(current&&(String(current.ownerId)!==String(user.id)||String(current.syncId)!==syncId)) return {ok:true,aborted:false,message:"This session no longer owns the shared calendar sync lock."};
    // A lease is intentionally absent between five-batch windows. Clear only
    // this user's matching progress record in that boundary case.
    if(current)props.deleteProperty(GOOGLE_CALENDAR_SYNC_LOCK_PROPERTY);
    const stateKey=googleCalendarSyncStateKey_(user.id,syncId),raw=props.getProperty(stateKey);
    if(raw){try{const state=JSON.parse(raw);if(String(state.userId)===String(user.id)&&String(state.syncId)===syncId)props.deleteProperty(stateKey);}catch(e){}}
    props.deleteProperty(googleCalendarFinalizeStateKey_(user.id,syncId));
    return {ok:true,aborted:true,message:"Sync session cancelled. Any already-verified cleanup remains safe; a later successful sync will reconcile the managed events."};
  } finally { guard.releaseLock(); }
}
function googleCalendarStopAllSyncLocks_(user) {
  // A student may stop only their own active synchronization. Administrators
  // do not get a cross-student override: the lock owner must release it.
  const guard=LockService.getScriptLock();
  if(!guard.tryLock(10000)) throw new Error("Calendar sync is currently writing a batch. Retry stopping your sync in a few seconds.");
  try {
    const props=PropertiesService.getScriptProperties();
    const current=googleCalendarSyncLockRead_();
    if(!current || Number(current.expiresAt)<=Date.now()) return {ok:true,stopped:false,clearedSessions:0,message:"You do not have an active calendar sync lock."};
    if(String(current.ownerId)!==String(user.id)) throw new Error("You can stop only your own calendar sync. The active lock belongs to another student.");
    // Clear only this owner's lock and progress state; preserve every other
    // student's sync state and all calendar events/registry rows.
    props.deleteProperty(GOOGLE_CALENDAR_SYNC_LOCK_PROPERTY);
    let clearedSessions=0;
    const all=props.getProperties();
    Object.keys(all).filter(k=>k.indexOf("GCAL_SYNC_")===0||k.indexOf("GCAL_FINALIZE_")===0).forEach(k=>{
      try {
        const state=JSON.parse(all[k]);
        if(String(state.userId)===String(user.id)){props.deleteProperty(k);clearedSessions++;}
      } catch(e) {}
    });
    return {ok:true,stopped:true,clearedSessions:clearedSessions,message:"Your calendar sync was stopped. Other students' syncs and calendar data were not changed."};
  } finally { guard.releaseLock(); }
}

function googleCalendarSyncLockStatus_(user) {
  const current=googleCalendarSyncLockRead_();
  if(!current||Number(current.expiresAt)<=Date.now())return {locked:false,active:false};
  return {locked:true,active:String(current.ownerId)===String(user.id),ownerLabel:String(current.ownerLabel||"another student"),expiresAt:Number(current.expiresAt),message:String(current.ownerId)===String(user.id)?"Your synchronization is in progress.":"Another student is synchronizing the shared calendar. Please wait before starting your sync."};
}

function googleCalendarSyncStateKey_(userId, syncId) {
  return "GCAL_SYNC_" + Utilities.base64EncodeWebSafe(String(userId) + ":" + String(syncId)).replace(/=+$/g, "").slice(0, 180);
}
function googleCalendarBatchSignature_(events) {
  const canonical=events.map(item=>[String(item.scope),String(item.sourceKey),String(item.date),String(item.summary||""),String(item.description||"")]);
  return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,JSON.stringify(canonical))).replace(/=+$/g,"");
}
function googleCalendarAssertNextBatch_(userId,syncId,batchIndex,totalBatches,batchSignature) {
  const props=PropertiesService.getScriptProperties(),key=googleCalendarSyncStateKey_(userId,syncId),raw=props.getProperty(key);
  if(!raw){if(batchIndex!==0)throw new Error("Calendar batches must start at batch 1. Restart synchronization.");return {alreadyApplied:false};}
  let state;try{state=JSON.parse(raw);}catch(e){throw new Error("Calendar sync session is corrupted. Start a new sync.");}
  if(state.userId!==String(userId)||state.syncId!==String(syncId)||Number(state.totalBatches)!==Number(totalBatches)||!Array.isArray(state.completed))throw new Error("Calendar sync session metadata changed. Start a new sync.");
  const next=state.completed.length;
  if(batchIndex<next&&state.completed[batchIndex]===batchIndex){
    const saved=props.getProperty(googleCalendarBatchLedgerKey_(userId,syncId,batchIndex));
    let ledger=null;try{ledger=JSON.parse(saved||"null");}catch(e){}
    if(!ledger||ledger.signature!==batchSignature)throw new Error("This batch ID was already saved with different event IDs or dates. No changes were made.");
    return {alreadyApplied:true};
  }
  if(batchIndex!==next)throw new Error("Calendar batches must be processed sequentially. Restart synchronization.");
  return {alreadyApplied:false};
}
function googleCalendarBatchLedgerKey_(userId,syncId,batchIndex) {
  const token=Utilities.base64EncodeWebSafe(String(userId)+":"+String(syncId)).replace(/=+$/g,"").slice(0,120);
  return "GCAL_BATCH_"+token+"_"+String(batchIndex);
}
function googleCalendarBatchManifest_(events,context) {
  return events.map(item=>{
    const identity=item.scope==="shared"?"shared":String(context.userId);
    const calendar=item.scope==="shared"?context.sharedCalendar:context.personalCalendar;
    const calendarId=String(calendar.getId()),registryKey=[calendarId,identity,String(item.sourceKey)].join("\u001f");
    const row=Number(context.index[registryKey]||0);
    if(!row)throw new Error("A batch event is missing its registry identity. No calendar cleanup is allowed.");
    const saved=context.rows[row-1];
    if(!saved||String(saved[0])!==calendarId||String(saved[1])!==identity||String(saved[2])!==String(item.sourceKey)||!String(saved[3]||"")||!String(saved[4]||""))throw new Error("A batch event registry identity could not be confirmed. No calendar cleanup is allowed.");
    return {calendarId:calendarId,identity:identity,sourceKey:String(item.sourceKey),eventId:String(saved[3]),marker:String(saved[4])};
  });
}
function googleCalendarMarkSyncBatch_(userId, syncId, batchIndex, totalBatches, batchSignature, eventCount, manifest) {
  const props=PropertiesService.getScriptProperties(),key=googleCalendarSyncStateKey_(userId,syncId);
  let state={userId:String(userId),syncId:String(syncId),totalBatches:Number(totalBatches),completed:[]};
  const raw=props.getProperty(key);
  if(raw){try{state=JSON.parse(raw);}catch(e){throw new Error("Calendar sync session is corrupted. Start a new sync.");}}
  if(state.userId!==String(userId)||state.syncId!==String(syncId)||Number(state.totalBatches)!==Number(totalBatches))throw new Error("Calendar sync session metadata changed. Start a new sync.");
  if(state.completed.includes(Number(batchIndex))){const saved=props.getProperty(googleCalendarBatchLedgerKey_(userId,syncId,batchIndex));let ledger=null;try{ledger=JSON.parse(saved||"null");}catch(e){}if(!ledger||ledger.signature!==batchSignature)throw new Error("A completed batch ID cannot be reused for different events.");return;}
  if(state.completed.length!==Number(batchIndex))throw new Error("Calendar batches must be recorded sequentially.");
  // Store each small batch receipt separately to stay below Script Properties' per-value limit.
  if(!Array.isArray(manifest)||manifest.length!==Number(eventCount)||manifest.some(x=>!x||!x.calendarId||!x.identity||!x.sourceKey||!x.eventId||!x.marker))throw new Error("The exact event ID manifest is incomplete. No calendar cleanup is allowed.");
  props.setProperty(googleCalendarBatchLedgerKey_(userId,syncId,batchIndex),JSON.stringify({signature:batchSignature,eventCount:Number(eventCount),manifest:manifest}));
  state.completed.push(Number(batchIndex));
  props.setProperty(key,JSON.stringify(state));
}
function googleCalendarFinalizeStateKey_(userId,syncId) {
  const token=Utilities.base64EncodeWebSafe(String(userId)+":"+String(syncId)).replace(/=+$/g,"").slice(0,120);
  return "GCAL_FINALIZE_"+token;
}
function googleCalendarFinalizeSync_(user,args) {
  const payload=args[0]||{},syncId=String(payload.syncId||"").trim(),totalBatches=Number(payload.totalBatches);
  if(!/^[A-Za-z0-9_-]{12,100}$/.test(syncId)||!Number.isInteger(totalBatches)||totalBatches<1||totalBatches>1000)throw new Error("Invalid calendar finalization request.");
  const guard=LockService.getScriptLock();
  if(!guard.tryLock(5000))throw new Error("Calendar is busy. Retry finalization; no stale events were deleted.");
  try {
    googleCalendarSyncLockRequireOwnerLocked_(user,syncId,totalBatches);
    const props=PropertiesService.getScriptProperties(),stateKey=googleCalendarSyncStateKey_(user.id,syncId),raw=props.getProperty(stateKey);
    if(!raw)throw new Error("No completed sync batches were recorded. Nothing was deleted.");
    const state=JSON.parse(raw);
    if(state.userId!==String(user.id)||state.syncId!==syncId||Number(state.totalBatches)!==totalBatches||!Array.isArray(state.completed)||state.completed.length!==totalBatches||state.completed.some((v,i)=>v!==i))throw new Error("Not all batches are confirmed. Stale calendar events were not deleted.");
    let totalEvents=0;const seen={};
    for(let b=0;b<totalBatches;b++){
      let receipt=null;try{receipt=JSON.parse(props.getProperty(googleCalendarBatchLedgerKey_(user.id,syncId,b))||"null");}catch(e){}
      if(!receipt||!receipt.signature||!Number.isInteger(Number(receipt.eventCount))||Number(receipt.eventCount)<1||Number(receipt.eventCount)>3||!Array.isArray(receipt.manifest)||receipt.manifest.length!==Number(receipt.eventCount))throw new Error("A confirmed batch is missing its exact event ID manifest. No calendar events were deleted.");
      for(const entry of receipt.manifest){
        if(!entry||!entry.calendarId||!entry.identity||!entry.sourceKey||!entry.eventId||!entry.marker)throw new Error("A batch manifest is incomplete. No calendar events were deleted.");
        const unique=[entry.calendarId,entry.identity,entry.sourceKey].join("\u001f");
        if(seen[unique])throw new Error("Duplicate event identity found in the batch manifests. No calendar events were deleted.");
        seen[unique]=true;totalEvents++;
      }
    }
    const finalKey=googleCalendarFinalizeStateKey_(user.id,syncId),existing=props.getProperty(finalKey);
    if(existing){let saved=null;try{saved=JSON.parse(existing);}catch(e){}if(!saved||saved.userId!==String(user.id)||saved.syncId!==syncId||Number(saved.totalBatches)!==totalBatches||Number(saved.totalEvents)!==totalEvents)throw new Error("The saved finalization checkpoint does not match this sync. No calendar events were deleted.");return {ok:true,finalized:false,phase:saved.phase,verified:saved.verifiedCount||0,totalEvents:totalEvents,message:"Calendar finalization checkpoint resumed."};}
    props.setProperty(finalKey,JSON.stringify({userId:String(user.id),syncId:syncId,totalBatches:totalBatches,totalEvents:totalEvents,phase:"verify",batchIndex:0,manifestOffset:0,verifiedCount:0,cleanupCursor:null}));
    return {ok:true,finalized:false,phase:"verify",verified:0,totalEvents:totalEvents,message:"All batches are recorded. Event verification will run in short resumable steps."};
  } finally {guard.releaseLock();}
}
function googleCalendarFinalizeSyncStep_(user,args) {
  const payload=args[0]||{},syncId=String(payload.syncId||"").trim(),totalBatches=Number(payload.totalBatches);
  if(!/^[A-Za-z0-9_-]{12,100}$/.test(syncId)||!Number.isInteger(totalBatches)||totalBatches<1||totalBatches>1000)throw new Error("Invalid calendar finalization step.");
  const record=googleCalendarStudentRow_(user.id),shared=googleCalendarGetOrCreateShared_(),personal=record.calendarId?CalendarApp.getCalendarById(record.calendarId):null;
  if(!personal)throw new Error("Personal calendar unavailable; stale events were not deleted.");
  const guard=LockService.getScriptLock();
  if(!guard.tryLock(5000))throw new Error("Calendar is busy. Retry this finalization step; no unverified events were deleted.");
  try {
    googleCalendarSyncLockRequireOwnerLocked_(user,syncId,totalBatches);
    const props=PropertiesService.getScriptProperties(),finalKey=googleCalendarFinalizeStateKey_(user.id,syncId),raw=props.getProperty(finalKey);
    if(!raw)throw new Error("No finalization checkpoint exists. Restart synchronization safely.");
    const progress=JSON.parse(raw);
    if(progress.userId!==String(user.id)||progress.syncId!==syncId||Number(progress.totalBatches)!==totalBatches)throw new Error("Finalization checkpoint ownership mismatch.");
    const registry=googleCalendarEventRegistry_();
    if(progress.phase==="verify"){
      const rows=registry.getDataRange().getValues(),registryByKey={};let syncRows=0;
      for(let r=1;r<rows.length;r++)if(String(rows[r][6])===syncId){
        const row=rows[r],key=[row[0],row[1],row[2]].join("\u001f");
        if(registryByKey[key])throw new Error("Duplicate managed event identity found in the registry. No stale events were deleted.");
        registryByKey[key]=row;syncRows++;
      }
      let processed=0;
      while(progress.batchIndex<totalBatches&&processed<2){
        const receipt=JSON.parse(props.getProperty(googleCalendarBatchLedgerKey_(user.id,syncId,progress.batchIndex))||"null");
        if(!receipt||!Array.isArray(receipt.manifest))throw new Error("A batch manifest is missing. No stale events were deleted.");
        if(progress.manifestOffset>=receipt.manifest.length){progress.batchIndex++;progress.manifestOffset=0;continue;}
        const entry=receipt.manifest[progress.manifestOffset],expectedCalendarId=String(entry.identity)==="shared"?String(shared.getId()):(String(entry.identity)===String(user.id)?String(personal.getId()):"");
        const key=[entry.calendarId,entry.identity,entry.sourceKey].join("\u001f"),row=registryByKey[key];
        if(!expectedCalendarId||String(entry.calendarId)!==expectedCalendarId||!row||String(row[3])!==String(entry.eventId)||String(row[4])!==String(entry.marker))throw new Error("The calendar registry does not match the exact batch event ID manifest. No stale events were deleted.");
        const cal=String(entry.identity)==="shared"?shared:personal;let event=null;
        try{event=cal.getEventById(String(entry.eventId));}catch(e){}
        if(!event||!String(event.getDescription()||"").split("\n").includes(String(entry.marker)))throw new Error("Calendar event ID verification failed for "+String(entry.sourceKey)+". No stale events were deleted.");
        progress.manifestOffset++;progress.verifiedCount++;processed++;
      }
      while(progress.batchIndex<totalBatches){
        const receipt=JSON.parse(props.getProperty(googleCalendarBatchLedgerKey_(user.id,syncId,progress.batchIndex))||"null");
        if(progress.manifestOffset<receipt.manifest.length)break;
        progress.batchIndex++;progress.manifestOffset=0;
      }
      if(progress.batchIndex>=totalBatches){
        if(syncRows!==Number(progress.totalEvents)||progress.verifiedCount!==Number(progress.totalEvents)||Object.keys(registryByKey).length!==Number(progress.totalEvents))throw new Error("The exact calendar event manifest and registry do not match. No stale events were deleted.");
        progress.phase="cleanup";progress.cleanupCursor=registry.getLastRow();
      }
      props.setProperty(finalKey,JSON.stringify(progress));
      return {ok:true,finalized:false,phase:progress.phase,verified:progress.verifiedCount,totalEvents:progress.totalEvents,cleanupCursor:progress.cleanupCursor,message:progress.phase==="cleanup"?"Every managed event passed exact ID verification. Safe cleanup is proceeding in small steps.":"Verifying managed calendar event IDs."};
    }
    if(progress.phase==="cleanup"){
      const allRows=registry.getDataRange().getValues(),protectedIds={};
      for(let i=1;i<allRows.length;i++)if(String(allRows[i][6])===syncId)protectedIds[String(allRows[i][0])+"\u001f"+String(allRows[i][3])]=true;
      let cursor=Math.min(Number(progress.cleanupCursor)||registry.getLastRow(),registry.getLastRow()),scanned=0,cleaned=0,deleted=0;
      while(cursor>=2&&scanned<40&&cleaned<2){
        const start=Math.max(2,cursor-39),block=registry.getRange(start,1,cursor-start+1,7).getValues();
        let stopped=false;
        for(let i=block.length-1;i>=0;i--){
          const rowNumber=start+i,row=block[i];cursor=rowNumber-1;scanned++;
          if(!row[0]||!row[1]||!row[2]||String(row[6])===syncId)continue;
          const calendarId=String(row[0]),identity=String(row[1]);
          if(!((calendarId===String(shared.getId())&&identity==="shared")||(calendarId===String(personal.getId())&&identity===String(user.id))))continue;
          const eventId=String(row[3]||""),marker=String(row[4]||"");
          if(eventId&&!protectedIds[calendarId+"\u001f"+eventId]){
            const cal=identity==="shared"?shared:personal;let event=null;
            try{event=cal.getEventById(eventId);}catch(e){}
            if(event&&marker&&String(event.getDescription()||"").split("\n").includes(marker)){event.deleteEvent();deleted++;}
          }
          // Clear only this verified user's stale registry row. If a request is
          // retried after a timeout, the blank row makes the operation idempotent.
          registry.getRange(rowNumber,1,1,7).clearContent();cleaned++;
          if(cleaned>=2){stopped=true;break;}
        }
        if(stopped)break;
      }
      progress.cleanupCursor=cursor;progress.removed=Number(progress.removed||0)+deleted;
      if(cursor<2){
        progress.phase="complete";
        props.setProperty(finalKey,JSON.stringify(progress));
        const removed=Number(progress.removed||0);
        props.deleteProperty(googleCalendarSyncStateKey_(user.id,syncId));
        for(let b=0;b<totalBatches;b++)props.deleteProperty(googleCalendarBatchLedgerKey_(user.id,syncId,b));
        props.deleteProperty(finalKey);props.deleteProperty(GOOGLE_CALENDAR_SYNC_LOCK_PROPERTY);
        return {ok:true,finalized:true,verified:progress.verifiedCount,totalEvents:progress.totalEvents,removed:removed,removedShared:0,removedPersonal:removed,message:"Calendar events verified and stale managed entries reconciled. Unrelated manually-created events were preserved."};
      }
      props.setProperty(finalKey,JSON.stringify(progress));
      return {ok:true,finalized:false,phase:"cleanup",verified:progress.verifiedCount,totalEvents:progress.totalEvents,cleanupCursor:cursor,removedSoFar:Number(progress.removed||0),message:"Verified events are safe. Removing stale managed entries in small steps."};
    }
    throw new Error("Unknown calendar finalization phase.");
  } finally {guard.releaseLock();}
}

function googleCalendarRemoveStaleBySync_(calendar,identity,syncId) {
  const registry=googleCalendarEventRegistry_(),rows=registry.getDataRange().getValues(),calendarId=calendar.getId(),removeRows=[];let removed=0;
  const protectedEventIds={};
  // An event ID referenced by any current-sync registry row is never deleted
  // while pruning an older duplicate/stale registry row.
  for(let i=1;i<rows.length;i++)if(String(rows[i][0])===calendarId&&String(rows[i][1])===String(identity)&&String(rows[i][6]||"")===String(syncId))protectedEventIds[String(rows[i][3])]=true;
  for(let i=1;i<rows.length;i++){
    if(String(rows[i][0])!==calendarId||String(rows[i][1])!==String(identity))continue;
    if(String(rows[i][6]||"")===String(syncId))continue;
    const eventId=String(rows[i][3]||""),marker=String(rows[i][4]||"");let event=null;
    if(!protectedEventIds[eventId]){
      try{event=calendar.getEventById(eventId);}catch(e){}
      if(event&&String(event.getDescription()||"").split("\n").includes(marker)){event.deleteEvent();removed++;}
    }
    removeRows.push(i+1);
  }
  removeRows.sort((a,b)=>b-a).forEach(row=>registry.deleteRow(row));
  return removed;
}
function googleCalendarHardReset_() {
  const result={deletedPersonalCalendars:0,deletedSharedCalendars:0,clearedRegistryRows:0,errors:[]};
  const sheet=googleCalendarStudentsSheet_(),rows=sheet.getDataRange().getValues();
  for(let i=1;i<rows.length;i++){
    const calendarId=String(rows[i][2]||"");
    let safeToClear=!calendarId;
    if(calendarId){try{const cal=CalendarApp.getCalendarById(calendarId);if(cal){cal.deleteCalendar();result.deletedPersonalCalendars++;}safeToClear=true;}catch(e){result.errors.push("Personal calendar row "+(i+1)+": "+String(e.message||e));}}
    if(safeToClear){try{sheet.getRange(i+1,3).setValue("");}catch(e){result.errors.push("Could not clear personal calendar reference row "+(i+1)+": "+String(e.message||e));}}
  }
  const props=PropertiesService.getScriptProperties(),allProps=props.getProperties(),sharedId=props.getProperty(GOOGLE_CALENDAR_SHARED_PROPERTY);
  props.deleteProperty(GOOGLE_CALENDAR_SYNC_LOCK_PROPERTY);
  Object.keys(allProps).filter(k=>k.indexOf("GCAL_SYNC_")===0).forEach(k=>{try{props.deleteProperty(k);}catch(e){result.errors.push("Sync session "+k+": "+String(e.message||e));}});
  if(sharedId){try{const cal=CalendarApp.getCalendarById(sharedId);if(cal){cal.deleteCalendar();result.deletedSharedCalendars++;}props.deleteProperty(GOOGLE_CALENDAR_SHARED_PROPERTY);}catch(e){result.errors.push("Shared calendar: "+String(e.message||e));}}
  try{
    const registry=googleCalendarEventRegistry_(),last=registry.getLastRow();
    if(last>1){result.clearedRegistryRows=last-1;registry.deleteRows(2,last-1);}
  }catch(e){result.errors.push("Calendar event registry: "+String(e.message||e));}
  result.ok=result.errors.length===0;
  return result;
}

function googleCalendarClearSchedule_(user) {
  requireAdmin_(user);
  const active=googleCalendarSyncLockRead_();
  if(active&&Number(active.expiresAt)>Date.now())throw new Error("A Google Calendar sync is in progress. Wait for it to finish before clearing the shared schedule.");
  const sharedId=PropertiesService.getScriptProperties().getProperty(GOOGLE_CALENDAR_SHARED_PROPERTY);
  if(!sharedId)return {ok:true,deleted:0,message:"No shared UPSC Google Calendar is configured; nothing needed to be deleted."};
  const calendar=CalendarApp.getCalendarById(sharedId);
  if(!calendar)throw new Error("The shared UPSC Google Calendar is not accessible. No registry entries were changed.");
  const registry=googleCalendarEventRegistry_(),rows=registry.getDataRange().getValues(),removeRows=[];
  let deleted=0,alreadyMissing=0;
  const isScheduleKey=key=>/^plan108-\d{1,3}-(study|checkpoint|csat)$/.test(key)||/^scheduled-(gs|csat)-mock(?:-reminder)?-\d{1,2}$/.test(key)||/^prelims-important-json_[A-Za-z0-9_-]{1,100}$/.test(key);
  const guard=LockService.getScriptLock();
  if(!guard.tryLock(10000))throw new Error("Calendar is busy. Retry the clear action in a few seconds.");
  try {
    // Re-check the sync lease while holding the script lock. Never clear while
    // a batch or finalization operation is mutating the same shared calendar.
    const latest=googleCalendarSyncLockRead_();
    if(latest&&Number(latest.expiresAt)>Date.now())throw new Error("A Google Calendar sync started before the clear operation acquired its lock. Nothing was deleted.");
    for(let i=1;i<rows.length;i++){
      if(String(rows[i][0])!==String(sharedId)||String(rows[i][1])!=="shared")continue;
      const key=String(rows[i][2]||"");if(!isScheduleKey(key))continue;
      const eventId=String(rows[i][3]||""),marker=String(rows[i][4]||"");let event=null;
      try{event=calendar.getEventById(eventId);}catch(e){}
      if(event&&marker&&String(event.getDescription()||"").split("\n").includes(marker)){event.deleteEvent();deleted++;}
      else alreadyMissing++;
      removeRows.push(i+1);
    }
    removeRows.sort((a,b)=>b-a).forEach(row=>registry.deleteRow(row));
  } finally {guard.releaseLock();}
  return {ok:true,deleted:deleted,alreadyMissing:alreadyMissing,registryRowsRemoved:removeRows.length,message:"Cleared "+deleted+" app-managed shared schedule event(s) from Google Calendar. Unrelated manual events and personal calendars were preserved."};
}

function googleCalendarSync_(user,args) {
  const payload=args[0]||{};
  const events=Array.isArray(payload.events)?payload.events:[];
  const batchIndex=Number(payload.batchIndex),totalBatches=Number(payload.totalBatches),maxBatchSize=3;
  const syncId=String(payload.syncId||"").trim();
  if(!/^[A-Za-z0-9_-]{12,100}$/.test(syncId))throw new Error("Invalid calendar sync session ID.");
  if(events.length<1||events.length>maxBatchSize)throw new Error("Calendar sync batches must contain between 1 and 3 events. Empty batches are not allowed.");
  if(!Number.isInteger(batchIndex)||!Number.isInteger(totalBatches)||batchIndex<0||totalBatches<1||batchIndex>=totalBatches||totalBatches>1000)throw new Error("Invalid calendar sync batch metadata.");

  // Validate the complete batch before any calendar mutation, so malformed later
  // entries cannot leave a partially-applied batch behind.
  const normalizedEvents=[],seen={};
  for(let i=0;i<events.length;i++){
    const item=events[i];
    if(!item||typeof item!=="object")throw new Error("Invalid calendar event at batch position "+(i+1)+".");
    const sourceKey=String(item.sourceKey||"").slice(0,300),date=String(item.date||"");
    googleCalendarDate_(date);
    if(!sourceKey)throw new Error("Invalid calendar event at batch position "+(i+1)+".");
    const scope=String(item.scope||""),uniqueKey=scope+":"+sourceKey;
    if(seen[uniqueKey])throw new Error("Duplicate calendar event key in batch: "+sourceKey+".");
    seen[uniqueKey]=true;
    const normalized={sourceKey:sourceKey,date:date,summary:String(item.summary||"UPSC study event").slice(0,250),description:String(item.description||"").slice(0,1500)};
    if(scope==="shared")googleCalendarValidateShared_(normalized);
    else if(scope==="personal"){
      if(!/^personal-(progress|mock|csat|pyq|revision|error)-[A-Za-z0-9_-]{1,260}$/.test(sourceKey))throw new Error("Invalid personal event key.");
    } else throw new Error("Invalid calendar event scope.");
    normalized.scope=scope;normalizedEvents.push(normalized);
  }

  let record=googleCalendarStudentRow_(user.id);
  if(!record.email)throw new Error("Enter your Google account email and save calendar access before syncing.");
  if(!record.calendarId||!CalendarApp.getCalendarById(record.calendarId)){
    const personalCreated=googleCalendarGetOrCreatePersonal_(user);record=googleCalendarStudentRow_(user.id);
    if(!personalCreated||!record.calendarId)throw new Error("Could not recreate your personal calendar after reset.");
  }
  // Claim or renew the lease for every request. This is important when the
  // fifth batch was saved but its HTTP response was lost: a retry must reacquire
  // the just-released lease before checking the saved batch receipt. The same
  // syncId and completion ledger span all five-batch connection windows.
  googleCalendarSyncLockClaim_(user,syncId,totalBatches);
  const shared=googleCalendarGetOrCreateShared_(),personal=CalendarApp.getCalendarById(record.calendarId);
  if(!personal)throw new Error("Your individual Google Calendar is unavailable. Contact the administrator.");
  const lock=LockService.getScriptLock();
  if(!lock.tryLock(5000))throw new Error("Another calendar sync is running. Retry this batch; no stale-event cleanup was run.");
  try{
    googleCalendarSyncLockRequireOwnerLocked_(user,syncId,totalBatches);
    const batchSignature=googleCalendarBatchSignature_(normalizedEvents);
    const batchCheck=googleCalendarAssertNextBatch_(user.id,syncId,batchIndex,totalBatches,batchSignature);
    let sharedCount=0,personalCount=0;
    if(!batchCheck.alreadyApplied){
      const context=googleCalendarCreateBatchContext_();
      context.userId=String(user.id);context.sharedCalendar=shared;context.personalCalendar=personal;
      for(let i=0;i<normalizedEvents.length;i++){
        const item=normalizedEvents[i],identity=item.scope==="shared"?"shared":String(user.id),calendar=item.scope==="shared"?shared:personal;
        googleCalendarUpsertAllDay_(calendar,item,identity,syncId,context);
        if(item.scope==="shared")sharedCount++;else personalCount++;
      }
      googleCalendarFlushBatchContext_(context);
      const manifest=googleCalendarBatchManifest_(normalizedEvents,context);
      googleCalendarMarkSyncBatch_(user.id,syncId,batchIndex,totalBatches,batchSignature,normalizedEvents.length,manifest);
    }else{
      sharedCount=normalizedEvents.filter(item=>item.scope==="shared").length;
      personalCount=normalizedEvents.filter(item=>item.scope==="personal").length;
    }
    const windowComplete=(batchIndex+1)%5===0&&(batchIndex+1)<totalBatches;
    if(windowComplete){
      // Release only this sync's lease, retaining the full ordered batch ledger.
      const props=PropertiesService.getScriptProperties(),active=googleCalendarSyncLockRead_();
      if(active&&String(active.ownerId)===String(user.id)&&String(active.syncId)===syncId)props.deleteProperty(GOOGLE_CALENDAR_SYNC_LOCK_PROPERTY);
    }
    return {ok:true,connected:true,batchIndex:batchIndex,totalBatches:totalBatches,batchComplete:true,alreadyApplied:batchCheck.alreadyApplied,windowComplete:windowComplete,nextWindowStartsAt:windowComplete?batchIndex+1:null,sharedSynced:sharedCount,personalSynced:personalCount,synced:sharedCount+personalCount,removedShared:0,removedPersonal:0,message:"Calendar sync batch "+(batchIndex+1)+" of "+totalBatches+" completed."};
  } finally {lock.releaseLock();}
}

function telegramDailyPlanSheet_() {
  const ss=getDatabase();let sheet=ss.getSheetByName(TELEGRAM_DAILY_PLAN_SHEET);
  const headers=["Day","Date","Phase","Subject","Focus","Checkpoint","UpdatedAt","TaskListJson"];
  if(!sheet){sheet=ss.insertSheet(TELEGRAM_DAILY_PLAN_SHEET);sheet.appendRow(headers);sheet.setFrozenRows(1);}
  if(sheet.getLastRow()===0)sheet.appendRow(headers);
  // Upgrade legacy mirrors in place; retain every existing row and student completion.
  if(sheet.getLastColumn()<8)sheet.getRange(1,8).setValue("TaskListJson");
  return sheet;
}
function telegramChecklistTaskId_(label) {
  const bytes=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,String(label||""),Utilities.Charset.UTF_8);
  return "t_"+bytes.slice(0,8).map(b=>((b+256)%256).toString(16).padStart(2,"0")).join("");
}
function saveTelegramDailyPlan_(user,args) {
  requireAdmin_(user);
  const rows=Array.isArray(args[0])?args[0]:[];
  if(!rows.length||rows.length>366)throw new Error("Telegram checklist mirror requires between 1 and 366 consecutive plan rows.");
  const firstDate=String(rows[0]&&rows[0].date||"");
  if(!isRealIsoDate_(firstDate))throw new Error("The first Telegram checklist date must be a valid YYYY-MM-DD date.");
  const start=new Date(firstDate+"T00:00:00Z");
  const clean=rows.map((r,i)=>{
    const day=Number(r&&r.day),date=String(r&&r.date||""),expected=new Date(start.getTime()+i*86400000).toISOString().slice(0,10);
    if(day!==i+1||date!==expected)throw new Error("Telegram checklist mirror must preserve the consecutive Day 1–Day "+rows.length+" sequence. Expected "+expected+" for Day "+(i+1)+".");
    const phase=String(r.phase||"").trim().slice(0,100),subject=String(r.subject||"").trim().slice(0,120),focus=String(r.focus||"").trim().slice(0,1200),checkpoint=String(r.checkpoint||"").trim().slice(0,180);
    let tasks=Array.isArray(r.tasks)?r.tasks:Array.isArray(r.subtopics_and_tasks)?r.subtopics_and_tasks:[];
    tasks=tasks.map(x=>String(x||"").trim()).filter(Boolean);
    if(tasks.length>30||tasks.some(x=>x.length>1200))throw new Error("Day "+day+" may contain at most 30 checklist tasks, each no longer than 1,200 characters.");
    if(!tasks.length)tasks=[subject,focus].filter(Boolean);
    if(!phase||!subject||!focus||!tasks.length)throw new Error("Each mirrored checklist day needs phase, subject, focus and at least one task.");
    return [day,date,phase,subject,focus,checkpoint,new Date(),JSON.stringify(tasks)];
  });
  const sheet=telegramDailyPlanSheet_(),last=sheet.getLastRow();
  if(last>1)sheet.getRange(2,1,last-1,8).clearContent();
  sheet.getRange(2,2,clean.length,1).setNumberFormat("@");
  sheet.getRange(2,1,clean.length,8).setValues(clean);
  SpreadsheetApp.flush();
  return {ok:true,rows:clean.length,taskDays:clean.length,message:"Telegram daily checklist automatically refreshed from the published "+clean.length+"-day master plan. Existing student completion history was preserved."};
}
function isRealIsoDate_(value) {
  const text=String(value||"");
  if(!/^\d{4}-\d{2}-\d{2}$/.test(text))return false;
  const parts=text.split("-").map(Number),date=new Date(0);
  date.setUTCHours(0,0,0,0);date.setUTCFullYear(parts[0],parts[1]-1,parts[2]);
  return date.getUTCFullYear()===parts[0]&&date.getUTCMonth()===parts[1]-1&&date.getUTCDate()===parts[2];
}
function telegramChecklistTaskCount_(date) {
  const plan=getTelegramDailyPlan_([date]).item;
  return plan&&Array.isArray(plan.tasks)&&plan.tasks.length?plan.tasks.length:(plan&&String(plan.checkpoint||"").trim()?7:6);
}
function telegramPlanDate_(value, timezone) {
  if(value instanceof Date && Number.isFinite(value.getTime())) {
    return Utilities.formatDate(value, timezone || Session.getScriptTimeZone(), "yyyy-MM-dd");
  }
  const text=String(value||"").trim();
  return isRealIsoDate_(text)?text:"";
}
function getTelegramDailyPlan_(args) {
  const date=String(args[0]||"");
  if(!isRealIsoDate_(date))throw new Error("Invalid checklist date.");
  const ss=getDatabase(),sheet=ss.getSheetByName(TELEGRAM_DAILY_PLAN_SHEET);
  if(!sheet||sheet.getLastRow()<2)return {ok:true,item:null};
  const rows=sheet.getRange(2,1,sheet.getLastRow()-1,Math.max(8,sheet.getLastColumn())).getValues();
  const timezone=ss.getSpreadsheetTimeZone();
  const found=rows.find(r=>telegramPlanDate_(r[1],timezone)===date);
  if(!found)return {ok:true,item:null};
  const item={day:Number(found[0]),date:telegramPlanDate_(found[1],timezone),phase:String(found[2]||"").trim(),subject:String(found[3]||"").trim(),focus:String(found[4]||"").trim(),checkpoint:String(found[5]||"").trim()};
  let tasks=[];try{tasks=JSON.parse(String(found[7]||"[]"));}catch(_){tasks=[];}
  if(!Array.isArray(tasks))tasks=[];
  item.tasks=tasks.map(x=>String(x||"").trim()).filter(Boolean).slice(0,30);
  item.taskIds=item.tasks.map((label,index)=>telegramChecklistTaskId_(label+"|"+index));
  // A dated but blank/incomplete row is not a published study plan.
  if(!(item.day>0&&item.subject&&item.focus))return {ok:true,item:null};
  return {ok:true,item};
}

// Returns the earliest fully published study-plan row strictly after the supplied date.
// Used by the background MCQ scheduler when today's plan has not been published.
function getNextTelegramDailyPlan_(args) {
  const afterDate=String(args[0]||"");
  if(!isRealIsoDate_(afterDate))throw new Error("Invalid upcoming-plan reference date.");
  const ss=getDatabase(),sheet=ss.getSheetByName(TELEGRAM_DAILY_PLAN_SHEET);
  if(!sheet||sheet.getLastRow()<2)return {ok:true,item:null};
  const rows=sheet.getRange(2,1,sheet.getLastRow()-1,6).getValues();
  const timezone=ss.getSpreadsheetTimeZone();
  const candidates=rows.map(r=>({
    day:Number(r[0]),date:telegramPlanDate_(r[1],timezone),phase:String(r[2]||"").trim(),
    subject:String(r[3]||"").trim(),focus:String(r[4]||"").trim(),checkpoint:String(r[5]||"").trim()
  })).filter(p=>p.date&&p.date>afterDate&&p.day>0&&p.subject&&p.focus);
  candidates.sort((a,b)=>a.date.localeCompare(b.date)||a.day-b.day);
  return {ok:true,item:candidates.length?candidates[0]:null};
}


function telegramChecklistSheet_() {
  const ss=getDatabase();let sh=ss.getSheetByName(TELEGRAM_CHECKLIST_SHEET);
  if(!sh){sh=ss.insertSheet(TELEGRAM_CHECKLIST_SHEET);sh.appendRow(["UserId","Date","TaskId","Completed","UpdatedAt"]);sh.setFrozenRows(1);}
  return sh;
}
function telegramDailyMcqStatusSheet_(){
  const ss=getDatabase();let sh=ss.getSheetByName("TelegramDailyMcqStatus");
  if(!sh){sh=ss.insertSheet("TelegramDailyMcqStatus");sh.appendRow(["UserId","Date","Completed","UpdatedAt"]);sh.setFrozenRows(1);}
  return sh;
}
function getTelegramDailyMcqStatus_(user,args){
  if(!user||!/^[0-9]+$/.test(String(user.id||"")))throw new Error("Verified student identity required.");
  const date=String(args[0]||"");if(!isRealIsoDate_(date))throw new Error("Invalid daily MCQ status date.");
  const sh=telegramDailyMcqStatusSheet_(),last=sh.getLastRow();if(last<2)return {ok:true,date,completed:false};
  const rows=sh.getRange(2,1,last-1,4).getValues();
  const row=rows.find(r=>String(r[0])===String(user.id)&&String(r[1])===date);
  return {ok:true,date,completed:!!(row&&row[2]===true)};
}
function setTelegramDailyMcqCompletion_(user,args){
  if(!user||!/^[0-9]+$/.test(String(user.id||"")))throw new Error("Verified student identity required.");
  const date=String(args[0]||"");if(!isRealIsoDate_(date))throw new Error("Invalid daily MCQ completion date.");
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  try{const sh=telegramDailyMcqStatusSheet_(),last=sh.getLastRow(),rows=last>1?sh.getRange(2,1,last-1,4).getValues():[];
    const idx=rows.findIndex(r=>String(r[0])===String(user.id)&&String(r[1])===date),now=new Date();
    if(idx>=0)sh.getRange(idx+2,3,1,2).setValues([[true,now]]);else sh.appendRow([String(user.id),date,true,now]);
    SpreadsheetApp.flush();return {ok:true,date,completed:true};
  }finally{lock.releaseLock();}
}

function getTelegramChecklist_(user,args) {
  if(!user||!/^[0-9]+$/.test(String(user.id||"")))throw new Error("Verified student identity required.");
  const date=String(args[0]||"");if(!isRealIsoDate_(date))throw new Error("Invalid checklist date.");
  const sh=telegramChecklistSheet_(),last=sh.getLastRow(),done=new Set();
  if(last>1){const rows=sh.getRange(2,1,last-1,5).getValues();rows.forEach(r=>{if(String(r[0]).trim()===String(user.id)&&telegramPlanDate_(r[1],"Asia/Kolkata")===date&&(r[3]===true||String(r[3]).toUpperCase()==="TRUE"))done.add(String(r[2]).trim());});}
  return {ok:true,date,completed:Array.from(done)};
}
function getTelegramChecklistHistory_(user,args) {
  if(!user||!/^[0-9]+$/.test(String(user.id||"")))throw new Error("Verified student identity required.");
  const from=String(args[0]||"0000-01-01"),to=String(args[1]||"9999-12-31");if(!isRealIsoDate_(from)||!isRealIsoDate_(to)||from>to)throw new Error("Invalid checklist history date range.");const sh=telegramChecklistSheet_(),last=sh.getLastRow(),days={};
  if(last>1)sh.getRange(2,1,last-1,5).getValues().forEach(r=>{const d=telegramPlanDate_(r[1],"Asia/Kolkata");if(String(r[0]).trim()===String(user.id)&&d>=from&&d<=to&&(r[3]===true||String(r[3]).toUpperCase()==="TRUE")){if(!days[d])days[d]=new Set();days[d].add(String(r[2]));}});
  return {ok:true,days:Object.keys(days).sort().map(date=>({date,completedCount:days[date].size}))};
}
function setTelegramChecklist_(user,args) {
  if(!user||!/^[0-9]+$/.test(String(user.id||"")))throw new Error("Verified student identity required.");
  const date=String(args[0]||""),taskId=String(args[1]||""),desired=args[2]===true;
  if(!isRealIsoDate_(date))throw new Error("Invalid checklist date.");
  const plan=getTelegramDailyPlan_([date]).item,allowedIds=plan&&Array.isArray(plan.taskIds)&&plan.taskIds.length?plan.taskIds:null;
  const validTask=allowedIds?allowedIds.includes(taskId):(/^[0-6]$/.test(taskId)&&Number(taskId)<telegramChecklistTaskCount_(date));
  if(!validTask)throw new Error("Invalid checklist item. Refresh the Telegram Mini App to load the current daily plan.");
  const lock=LockService.getScriptLock();lock.waitLock(20000);
  try{
    const sh=telegramChecklistSheet_(),last=sh.getLastRow(),rows=last>1?sh.getRange(2,1,last-1,5).getValues():[];
    const matches=[];
    rows.forEach((r,i)=>{if(String(r[0]).trim()===String(user.id)&&telegramPlanDate_(r[1],"Asia/Kolkata")===date&&String(r[2]).trim()===taskId)matches.push(i+2);});
    const now=new Date();
    // Idempotent upsert: update all legacy duplicates, but do not delete rows in the
    // student's progress ledger during a save. A separate archived cleanup can consolidate them.
    if(matches.length){
      matches.forEach(rowNumber=>sh.getRange(rowNumber,4,1,2).setValues([[desired,now]]));
    } else {
      sh.appendRow([String(user.id),date,taskId,desired,now]);
    }
    SpreadsheetApp.flush();
    // Read back the exact composite key. Retry briefly for transient Sheets read-after-write lag.
    let verifiedRows=[];
    for(let attempt=0;attempt<3;attempt++){
      const endRow=sh.getLastRow();
      const fresh=endRow>1?sh.getRange(2,1,endRow-1,5).getValues():[];
      verifiedRows=fresh.filter(r=>String(r[0]).trim()===String(user.id)&&telegramPlanDate_(r[1],"Asia/Kolkata")===date&&String(r[2]).trim()===taskId);
      if(verifiedRows.length&&verifiedRows.every(r=>(r[3]===true||String(r[3]).toUpperCase()==="TRUE")===desired))break;
      Utilities.sleep(150*(attempt+1));
      SpreadsheetApp.flush();
    }
    const verified=verifiedRows.length>0&&verifiedRows.every(r=>(r[3]===true||String(r[3]).toUpperCase()==="TRUE")===desired);
    if(!verified)throw new Error("Checklist save could not be verified after read-back. Your existing checklist rows were preserved; refresh and retry.");
    const completedSet=new Set();
    const finalRows=sh.getLastRow()>1?sh.getRange(2,1,sh.getLastRow()-1,5).getValues():[];
    finalRows.forEach(r=>{if(String(r[0]).trim()===String(user.id)&&telegramPlanDate_(r[1],"Asia/Kolkata")===date&&(r[3]===true||String(r[3]).toUpperCase()==="TRUE"))completedSet.add(String(r[2]).trim());});
    return {ok:true,date,taskId,checked:desired,completed:Array.from(completedSet),updatedRows:matches.length||1,verified:true};
  }finally{lock.releaseLock();}
}

function toggleTelegramChecklist_(user,args) {
  if(!user||!/^[0-9]+$/.test(String(user.id||"")))throw new Error("Verified student identity required.");
  const date=String(args[0]||""),taskId=String(args[1]||"");
  if(!isRealIsoDate_(date))throw new Error("Invalid checklist date.");
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  try {
    const sh=telegramChecklistSheet_(),last=sh.getLastRow(),rows=last>1?sh.getRange(2,1,last-1,5).getValues():[];
    const matches=[];rows.forEach((r,i)=>{if(String(r[0])===String(user.id)&&String(r[1])===date&&String(r[2])===taskId)matches.push(i+2);});
    const current=matches.length>0&&rows[matches[matches.length-1]-2][3]===true;
    // Validate against the plan and commit the inverse while holding the same lock.
    const plan=getTelegramDailyPlan_([date]).item,allowedIds=plan&&Array.isArray(plan.taskIds)&&plan.taskIds.length?plan.taskIds:null;
    const validTask=allowedIds?allowedIds.includes(taskId):(/^[0-6]$/.test(taskId)&&Number(taskId)<telegramChecklistTaskCount_(date));
    if(!validTask)throw new Error("Invalid checklist item. Refresh the Telegram Mini App to load the current daily plan.");
    const desired=!current,now=new Date();
    if(matches.length){matches.forEach(r=>sh.getRange(r,4,1,2).setValues([[desired,now]]));const keep=matches[matches.length-1];matches.slice(0,-1).sort((a,b)=>b-a).forEach(r=>sh.deleteRow(r));}
    else sh.appendRow([String(user.id),date,taskId,desired,now]);
    SpreadsheetApp.flush();
    const completedSet=new Set(),fresh=sh.getLastRow()>1?sh.getRange(2,1,sh.getLastRow()-1,5).getValues():[];
    fresh.forEach(r=>{if(String(r[0])===String(user.id)&&String(r[1])===date&&r[3]===true)completedSet.add(String(r[2]));});
    if(completedSet.has(taskId)!==desired)throw new Error("Checklist toggle could not be verified. Refresh and retry.");
    return {ok:true,date,taskId,checked:desired,completed:Array.from(completedSet),verified:true};
  } finally {lock.releaseLock();}
}




// Shared, pre-generated CSAT concept bank: one validated 40-question record per
// planner date/day, generated in one Gemini request and split into four student sets.
// Each student claims from the same immutable bank; retrieval never invokes Gemini.
const GEMINI_CSAT_POOL_SHEET_="GEMINI_CSAT_POOL";
const GEMINI_CSAT_CLAIMS_SHEET_="GEMINI_CSAT_CLAIMS";
function geminiCsatCompactPoolKey_(date){
  const d=String(date||"").trim();if(!isRealIsoDate_(d))throw new Error("A valid CSAT practice date is required.");
  const raw=["csat-manual-compact-v1",d].join("|");
  const digest=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,raw,Utilities.Charset.UTF_8);
  return digest.map(b=>((b+256)%256).toString(16).padStart(2,"0")).join("");
}
function geminiCsatPoolKey_(ctx){
  const c=ctx||{},date=String(c.date||""),day=String(c.day??"0"),revision=String(c.revisionDate||date),subject=String(c.subject||"Daily CSAT practice").trim(),focus=String(c.focus||"UPSC CSAT comprehension, logical reasoning, quantitative aptitude and decision making").trim();
  if(!isRealIsoDate_(date)||!/^[0-9]+$/.test(day)||Number(day)<0||Number(day)>108||!isRealIsoDate_(revision)||!subject||!focus)throw new Error("A valid India date, optional planner day (0 when missing), subject, focus and revision date are required for CSAT practice.");
  const raw=["csat-shared-bank-v6-daily-full","full",revision,date,day,subject,focus].join("|");
  const digest=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,raw,Utilities.Charset.UTF_8);
  return digest.map(b=>((b+256)%256).toString(16).padStart(2,"0")).join("");
}
function geminiCsatPoolSheet_(){const ss=getDatabase();let sh=ss.getSheetByName(GEMINI_CSAT_POOL_SHEET_);if(!sh){sh=ss.insertSheet(GEMINI_CSAT_POOL_SHEET_);sh.appendRow(["PoolKey","BatchIndex","ChallengeJson","CreatedAt"]);sh.setFrozenRows(1);}return sh;}
function geminiCsatClaimsSheet_(){const ss=getDatabase();let sh=ss.getSheetByName(GEMINI_CSAT_CLAIMS_SHEET_);if(!sh){sh=ss.insertSheet(GEMINI_CSAT_CLAIMS_SHEET_);sh.appendRow(["UserId","PoolKey","BatchIndex","CreatedAt","RequestId"]);sh.setFrozenRows(1);}return sh;}
function geminiCsatWordCount_(value){return (String(value||"").match(/[A-Za-z0-9]+(?:['’\-][A-Za-z0-9]+)*/g)||[]).length;}
function geminiCsatNormalizeStem_(value){return String(value||"").normalize?String(value||"").normalize("NFKC").toLowerCase().replace(/[^a-z0-9]+/g," ").trim():String(value||"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();}
function geminiCsatAllQuestionStems_(challenge){if(!challenge||typeof challenge!=="object")return [];const out=[];if(Array.isArray(challenge.questions))challenge.questions.forEach(q=>{if(q&&q.stem)out.push(geminiCsatNormalizeStem_(q.stem));});if(Array.isArray(challenge.passages))challenge.passages.forEach(p=>{if(Array.isArray(p&&p.questions))p.questions.forEach(q=>{if(q&&q.stem)out.push(geminiCsatNormalizeStem_(q.stem));});});return Array.from(new Set(out.filter(Boolean)));}
function geminiCsatHistoricalDuplicateDetails_(candidate,rows,excludeKey){
  const byStem=new Map();
  (rows||[]).forEach(r=>{
    const poolKey=String(r&&r[0]||"");if(excludeKey&&poolKey===String(excludeKey))return;
    let bank;try{bank=JSON.parse(String(r&&r[2]||"{}"));}catch(_){return;}
    const created=r&&r[3] instanceof Date?Utilities.formatDate(r[3],Session.getScriptTimeZone(),"yyyy-MM-dd"):"unknown date";
    geminiCsatAllQuestionStems_(bank).forEach(stem=>{if(!byStem.has(stem))byStem.set(stem,created);});
  });
  const seen=new Set(),details=[];
  (candidate||[]).forEach((stem,index)=>{if(stem&&byStem.has(stem)&&!seen.has(stem)){seen.add(stem);details.push({questionNumber:index+1,stem:stem,previouslyPublishedDate:byStem.get(stem)});}});
  return details;
}
function geminiCsatDuplicateError_(details){
  const preview=(details||[]).slice(0,5).map(x=>"Q"+x.questionNumber+" (previously published "+x.previouslyPublishedDate+'): "'+x.stem+'"').join("; ");
  return "CSAT bank rejected: "+details.length+" question stem(s) duplicate previously published CSAT questions. "+preview+(details.length>5?"; and "+(details.length-5)+" more.":"")+" Review the listed questions and replace them with genuinely new questions before publishing.";
}
function geminiCsatChallengeIsValid_(c,miniMode){
  const mini=miniMode===true,passageCount=mini?2:8,passageQuestionsExpected=mini?1:2,total=mini?4:40,nonPassageExpected=mini?2:24;
  if(!c||typeof c!=="object"||!String(c.conceptTitle||"").trim()||geminiCsatWordCount_(c.currentAffairsConcept)<180||!Array.isArray(c.passages)||c.passages.length!==passageCount||!Array.isArray(c.questions)||c.questions.length!==total||!Array.isArray(c.sources)||(c.sourceMode!=="manual"&&(!c.sources.length||c.sources.some(x=>!x||!String(x.title||"").trim()||!/^https:\/\/(?:www\.)?pib\.gov\.in\//i.test(String(x.url||""))))))return false;
  if(c.bankMode&&String(c.bankMode)!==(mini?"mini":"full"))return false;
  const passageQuestions=[];
  for(let i=0;i<c.passages.length;i++){
    const p=c.passages[i];if(!p||geminiCsatWordCount_(p.text)<180||geminiCsatWordCount_(p.text)>260||!Array.isArray(p.questions)||p.questions.length!==passageQuestionsExpected)return false;
    for(const q of p.questions){if(!q||q.section!=="Passage Comprehension"||Number(q.passageIndex)!==i)return false;passageQuestions.push(q);}
  }
  const flat=c.questions,flatPassage=flat.filter(q=>q&&q.section==="Passage Comprehension"),nonPassage=flat.filter(q=>q&&q.section!=="Passage Comprehension");
  if(flatPassage.length!==passageQuestions.length||nonPassage.length!==nonPassageExpected)return false;
  const nestedKeys=passageQuestions.map(q=>String(q.id||"")+"|"+String(q.stem||"")),flatKeys=flatPassage.map(q=>String(q.id||"")+"|"+String(q.stem||""));
  if(nestedKeys.some(k=>!flatKeys.includes(k))||flatKeys.some(k=>!nestedKeys.includes(k)))return false;
  const sections={"Logical Reasoning":0,"Quantitative Aptitude":0,"Decision Making":0};
  for(const q of flat){if(!q||!Object.prototype.hasOwnProperty.call(sections,q.section)&&q.section!=="Passage Comprehension"||!String(q.stem||"").trim()||!Array.isArray(q.options)||q.options.length!==4||new Set(q.options.map(String)).size!==4||!Number.isInteger(q.correctIndex)||q.correctIndex<0||q.correctIndex>3||!String(q.explanation||"").trim())return false;if(q.section!=="Passage Comprehension")sections[q.section]++;}
  if(geminiCsatAllQuestionStems_(c).length!==total)return false;
  if(mini)return sections["Logical Reasoning"]===1&&sections["Quantitative Aptitude"]===1&&sections["Decision Making"]===0;
  if(sections["Logical Reasoning"]!==8||sections["Quantitative Aptitude"]!==8||sections["Decision Making"]!==8)return false;
  // Every 10-question student set is two passages plus 2 questions from each remaining category.
  for(let set=0;set<4;set++){
    const passageSlice=c.passages.slice(set*2,set*2+2).flatMap(p=>p.questions),otherSlice=nonPassage.slice(set*6,set*6+6);
    if(passageSlice.length!==4||otherSlice.filter(q=>q.section==="Logical Reasoning").length!==2||otherSlice.filter(q=>q.section==="Quantitative Aptitude").length!==2||otherSlice.filter(q=>q.section==="Decision Making").length!==2)return false;
  }
  return true;
}
function geminiCsatStudentSet_(bank,setIndex){const start=Math.max(0,Math.min(3,Number(setIndex)||0)),passages=bank.passages.slice(start*2,start*2+2),passageQuestions=passages.flatMap(p=>p.questions),nonPassage=bank.questions.filter(q=>q.section!=="Passage Comprehension").slice(start*6,start*6+6),questions=passageQuestions.concat(nonPassage);return {conceptTitle:bank.conceptTitle,currentAffairsConcept:bank.currentAffairsConcept,passages,questions,sources:bank.sources,bankMode:"full",setIndex:start};}
function geminiCsatStudentSetForCount_(bank,setIndex,count,requestedCount){
  const start=Math.max(0,Math.min(3,Number(setIndex)||0));
  if(Number(requestedCount)!==15)return geminiCsatStudentSet_(bank,start);
  const passageStart=start===2?6:start*3,passageTake=start===2?2:3,perSection=start===2?2:3,sectionStart=start*3;
  const passages=bank.passages.slice(passageStart,passageStart+passageTake),passageQuestions=passages.flatMap(p=>p.questions);
  const other=bank.questions.filter(q=>q.section!=="Passage Comprehension"),sections=["Logical Reasoning","Quantitative Aptitude","Decision Making"],nonPassage=[];
  sections.forEach(section=>nonPassage.push(...other.filter(q=>q.section===section).slice(sectionStart,sectionStart+perSection)));
  const questions=passageQuestions.concat(nonPassage),expected=Number(count)===15?15:10;
  if(questions.length!==expected)throw new Error("The published CSAT bank cannot supply the required balanced set.");
  return {conceptTitle:bank.conceptTitle,currentAffairsConcept:bank.currentAffairsConcept,passages,questions,sources:bank.sources,bankMode:"full",setIndex:start};
}

function getGeminiCsatRetryState_(user,args){if(!user||!/^[0-9]+$/.test(String(user.id||"")))throw new Error("Verified identity required.");const date=String(args&&args[0]||"");if(!isRealIsoDate_(date))throw new Error("A valid retry-state date is required.");return {ok:true,nextAttemptAt:Number(PropertiesService.getScriptProperties().getProperty("GEMINI_CSAT_NEXT_RETRY_"+date)||0)};}
function saveGeminiCsatRetryState_(user,args){if(!user||!/^[0-9]+$/.test(String(user.id||"")))throw new Error("Verified identity required.");const date=String(args&&args[0]||""),next=Number(args&&args[1]||0);if(!isRealIsoDate_(date)||!Number.isFinite(next)||next<0)throw new Error("Invalid CSAT retry state.");const props=PropertiesService.getScriptProperties(),key="GEMINI_CSAT_NEXT_RETRY_"+date;if(next===0)props.deleteProperty(key);else props.setProperty(key,String(Math.floor(next)));return {ok:true,nextAttemptAt:next};}
function getGeminiCsatPool_(user,args){if(!user||!/^[0-9]+$/.test(String(user.id||"")))throw new Error("Verified identity required.");const ctx=args&&args[0]||{},key=geminiCsatPoolKey_(ctx),required=1,sh=geminiCsatPoolSheet_(),last=sh.getLastRow(),rows=last>1?sh.getRange(2,1,last-1,4).getValues().filter(r=>String(r[0])===key).sort((a,b)=>Number(a[1])-Number(b[1])):[];let sharedConcept=null;if(rows.length){try{const first=JSON.parse(String(rows[0][2]||"{}"));sharedConcept={conceptTitle:String(first.conceptTitle||""),currentAffairsConcept:String(first.currentAffairsConcept||""),sources:Array.isArray(first.sources)?first.sources:[]};}catch(_){}}return {ok:true,count:rows.length,ready:rows.length===required,complete:rows.length===required,required,sharedConcept};}
function saveGeminiCsatPool_(user,args){if(!user||!/^[0-9]+$/.test(String(user.id||"")))throw new Error("Verified identity required.");const ctx=args&&args[0]||{},challenge=args&&args[1],expected=Number(args&&args[2]),batchIndex=Number(args&&args[3]),key=geminiCsatPoolKey_(ctx),mini=String(ctx.bankMode||"full")==="mini",required=1;if(batchIndex!==0||!geminiCsatChallengeIsValid_(challenge,mini))throw new Error("The complete CSAT bank failed the required question distribution or content validation.");const lock=LockService.getScriptLock();lock.waitLock(10000);try{const sh=geminiCsatPoolSheet_(),last=sh.getLastRow(),rows=last>1?sh.getRange(2,1,last-1,4).getValues():[],matching=rows.filter(r=>String(r[0])===key);if(matching.length>=required)return {ok:true,created:false,count:matching.length};if(expected!==matching.length) return {ok:true,created:false,stale:true,count:matching.length};
  // Reject duplicate normalized stems against every earlier CSAT bank, including legacy 4×10 banks.
  const candidate=geminiCsatAllQuestionStems_(challenge),candidateSet=new Set(candidate),historical=new Set();
  rows.forEach(r=>{if(String(r[0])===key)return;try{geminiCsatAllQuestionStems_(JSON.parse(String(r[2]||"{}"))).forEach(stem=>historical.add(stem));}catch(_){}});
  const duplicates=geminiCsatHistoricalDuplicateDetails_(candidate,rows,key);if(duplicates.length)throw new Error(geminiCsatDuplicateError_(duplicates));
  const own=new Set();for(const stem of candidate){if(own.has(stem))throw new Error("CSAT bank rejected: duplicate question stems inside the 40-question bank.");own.add(stem);}
  sh.appendRow([key,0,JSON.stringify(challenge),new Date()]);SpreadsheetApp.flush();return {ok:true,created:true,count:1};}finally{lock.releaseLock();}}
function importManualGeminiCsatBank_(user,args){
  requireAdmin_(user);
  const ctx=args&&args[0]||{},challenge=args&&args[1]||{};
  if(!isRealIsoDate_(String(ctx.date||"")))throw new Error("A valid CSAT bank date is required.");
  if(String(ctx.bankMode||"full")==="compact"){
    const q=Array.isArray(challenge.questions)?challenge.questions:[],p=Array.isArray(challenge.passages)?challenge.passages:[];
    const validPassageLayout=(p.length===1&&Array.isArray(p[0].questions)&&p[0].questions.length===3)||(p.length===3&&p.every(x=>Array.isArray(x.questions)&&x.questions.length===1));
    if(!String(challenge.conceptTitle||"").trim()||q.length!==16||!validPassageLayout||p.some(x=>geminiCsatWordCount_(x.text)<30))throw new Error("Compact daily CSAT bank requires 16 questions and either one passage with three linked questions or three passages with one linked question each.");
    const counts={"Quantitative Aptitude":0,"Logical Reasoning":0,"Passage Comprehension":0},seen=new Set();
    q.forEach((item,i)=>{if(!item||!Object.prototype.hasOwnProperty.call(counts,item.section)||!String(item.stem||"").trim()||!Array.isArray(item.options)||item.options.length!==4||new Set(item.options.map(x=>String(x).trim().toLowerCase())).size!==4||!Number.isInteger(item.correctIndex)||item.correctIndex<0||item.correctIndex>3||!String(item.explanation||"").trim())throw new Error("Compact CSAT question "+(i+1)+" failed validation.");counts[item.section]++;const key=geminiCsatNormalizeStem_(item.stem);if(seen.has(key))throw new Error("Duplicate question stem in compact CSAT bank.");seen.add(key);});
    if(counts["Quantitative Aptitude"]!==10||counts["Logical Reasoning"]!==3||counts["Passage Comprehension"]!==3)throw new Error("Compact CSAT distribution must be 10 numeracy, 3 logical reasoning and 3 passage questions.");
    const nested=p.flatMap((x,pi)=>(x.questions||[]).map(n=>({...n,__passageIndex:pi})));if(nested.length!==3||nested.some(n=>!q.some(f=>f.id===n.id&&f.stem===n.stem&&f.section==="Passage Comprehension")||Number(n.passageIndex)!==n.__passageIndex))throw new Error("Passage-linked questions do not match the question list or passage indexes.");
    challenge.sourceMode="manual";challenge.bankMode="compact";challenge.sources=[];
    if(!geminiCsatCompactChallengeIsValid_(challenge))throw new Error("Compact CSAT bank failed full publication integrity validation. Check question distribution, options, answer keys, explanations and passage links.");
    const key=geminiCsatCompactPoolKey_(ctx.date),lock=LockService.getScriptLock();lock.waitLock(10000);
    try{const sh=geminiCsatPoolSheet_(),last=sh.getLastRow(),rows=last>1?sh.getRange(2,1,last-1,4).getValues():[],matching=rows.filter(r=>String(r[0])===key);if(matching.length)throw new Error("A CSAT bank is already published for this date and planner context. Existing bank was not overwritten.");const candidate=q.map(item=>geminiCsatNormalizeStem_(item.stem));const duplicates=geminiCsatHistoricalDuplicateDetails_(candidate,rows,key);if(duplicates.length)throw new Error(geminiCsatDuplicateError_(duplicates));sh.appendRow([key,0,JSON.stringify(challenge),new Date()]);SpreadsheetApp.flush();}finally{lock.releaseLock();}
    return {ok:true,created:true,count:1,mode:"manual-json-compact",date:ctx.date};
  }
  if(String(ctx.bankMode||"full")!=="full")throw new Error("Unsupported CSAT bank mode.");
  challenge.sourceMode="manual";challenge.bankMode="full";challenge.sources=Array.isArray(challenge.sources)?challenge.sources:[];
  const result=saveGeminiCsatPool_(user,[ctx,challenge,0,0]);
  return {ok:true,created:result.created!==false,count:result.count||1,mode:"manual-json",date:ctx.date};
}
function geminiCsatCompactChallengeIsValid_(c){
  if(!c||typeof c!=="object"||c.bankMode!=="compact"||!String(c.conceptTitle||"").trim()||!Array.isArray(c.questions)||c.questions.length!==16||!Array.isArray(c.passages))return false;
  const counts={"Quantitative Aptitude":0,"Logical Reasoning":0,"Passage Comprehension":0},seen=new Set();
  for(const q of c.questions){
    if(!q||!Object.prototype.hasOwnProperty.call(counts,q.section)||!String(q.stem||"").trim()||!Array.isArray(q.options)||q.options.length!==4||q.options.some(x=>!String(x??"").trim())||new Set(q.options.map(x=>String(x).trim().toLowerCase())).size!==4||!Number.isInteger(q.correctIndex)||q.correctIndex<0||q.correctIndex>3||!String(q.explanation||"").trim())return false;
    const stem=geminiCsatNormalizeStem_(q.stem);if(!stem||seen.has(stem))return false;seen.add(stem);counts[q.section]++;
  }
  if(counts["Quantitative Aptitude"]!==10||counts["Logical Reasoning"]!==3||counts["Passage Comprehension"]!==3)return false;
  if(c.passages.length!==1&&c.passages.length!==3)return false;
  const linked=c.passages.flatMap((p,pi)=>{
    if(!p||geminiCsatWordCount_(p.text)<30||!Array.isArray(p.questions)||p.questions.length!==(c.passages.length===1?3:1))return [{invalid:true}];
    return p.questions.map(q=>({...q,__passageIndex:pi}));
  });
  if(linked.length!==3||linked.some(q=>q.invalid||q.section!=="Passage Comprehension"||Number(q.passageIndex)!==q.__passageIndex||!String(q.stem||"").trim()))return false;
  const questionById=new Map(c.questions.filter(q=>q.id).map(q=>[String(q.id),q]));
  return linked.every(q=>{const match=q.id?questionById.get(String(q.id)):c.questions.find(x=>x.section==="Passage Comprehension"&&x.stem===q.stem);return !!match&&match.section==="Passage Comprehension"&&match.stem===q.stem&&match.correctIndex===q.correctIndex&&JSON.stringify(match.options)===JSON.stringify(q.options);});
}
function readDailyCsatBatch_(user,args){
  if(!user||!/^[0-9]+$/.test(String(user.id||"")))throw new Error("Verified student identity required.");
  const ctx=args&&args[0]||{},requestedCount=Number(ctx.deliveryCount)===15?15:10,fullKey=geminiCsatPoolKey_(ctx),compactKey=geminiCsatCompactPoolKey_(ctx.date),requestId=String(ctx.requestId||"").trim();
  if(requestId&&!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId))throw new Error("Invalid CSAT claim request ID.");
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  try{
    const pool=geminiCsatPoolSheet_(),last=pool.getLastRow(),allPoolRows=last>1?pool.getRange(2,1,last-1,4).getValues():[];
    let key=fullKey,rows=allPoolRows.filter(r=>String(r[0])===fullKey).sort((a,b)=>Number(a[1])-Number(b[1]));
    // Manual 16-question banks use a date-only key so planner metadata cannot
    // make a successfully published bank invisible to students.
    if(!rows.length){const compactRows=allPoolRows.filter(r=>String(r[0])===compactKey).sort((a,b)=>Number(a[1])-Number(b[1]));if(compactRows.length){key=compactKey;rows=compactRows;}}
    if(rows.length!==1||Number(rows[0]&&rows[0][1])!==0)return {ok:true,ready:false,bankCount:0,required:40,remaining:40,message:"The shared CSAT bank for this date is not ready. Check the admin publication status; student retrieval does not call Gemini."};
    const storedChallenge=rows.length?JSON.parse(String(rows[0][2]||"{}")):null;
    if(storedChallenge&&storedChallenge.bankMode==="compact"){
      if(!geminiCsatCompactChallengeIsValid_(storedChallenge))throw new Error("The published 16-question CSAT bank failed integrity validation. No student claim was consumed; ask an administrator to inspect and republish the bank.");
      const claims=geminiCsatClaimsSheet_(),claimLast=claims.getLastRow(),all=claimLast>1?claims.getRange(2,1,claimLast-1,5).getValues():[];
      const own=all.filter(r=>String(r[0])===String(user.id)&&String(r[1])===key),prior=requestId?own.find(r=>String(r[4])===requestId)||null:null;
      if(own.length&&!prior)return {ok:true,ready:false,bankCount:1,total:16,remaining:0,message:"You have already claimed today's 16-question CSAT set."};
      if(!prior){claims.appendRow([String(user.id),key,0,new Date(),requestId||Utilities.getUuid()]);SpreadsheetApp.flush();}
      return {ok:true,ready:true,challenge:storedChallenge,bankCount:16,total:16,deliveryCount:16,setNumber:1,cycleSetNumber:1,cycleNumber:1,remaining:0,completed:16,bankId:"csat_"+key,miniMode:false,compactMode:true,duplicateClaim:!!prior};
    }
    const claims=geminiCsatClaimsSheet_(),claimLast=claims.getLastRow(),all=claimLast>1?claims.getRange(2,1,claimLast-1,5).getValues():[];
    const own=all.filter(r=>String(r[0])===String(user.id)&&String(r[1])===key);let prior=requestId?own.find(r=>String(r[4])===requestId)||null:null;
    const cycleSize=requestedCount===15?3:4;let batchIndex;
    if(prior)batchIndex=Number(prior[2]);else{batchIndex=own.length%cycleSize;claims.appendRow([String(user.id),key,batchIndex,new Date(),requestId||Utilities.getUuid()]);SpreadsheetApp.flush();}
    if(!Number.isInteger(batchIndex)||batchIndex<0||batchIndex>=cycleSize)throw new Error("Saved CSAT claim is invalid.");
    const count=requestedCount===15&&batchIndex===2?10:requestedCount;
    const stored=JSON.parse(String(rows[0][2]||"{}"));if(!geminiCsatChallengeIsValid_(stored,false))throw new Error("The published CSAT bank failed integrity validation.");
    const challenge=geminiCsatStudentSetForCount_(stored,batchIndex,count,requestedCount);
    const setNumber=prior?Math.max(1,own.findIndex(r=>String(r[4])===requestId)+1):own.length+1;
    const completed=requestedCount===15?([15,30,40][batchIndex]||40):Math.min(40,(batchIndex+1)*10);
    return {ok:true,ready:true,challenge,bankCount:40,total:40,deliveryCount:challenge.questions.length,setNumber,cycleSetNumber:batchIndex+1,cycleNumber:Math.floor((setNumber-1)/cycleSize)+1,remaining:Math.max(0,40-completed),completed,bankId:"csat_"+key,miniMode:false,duplicateClaim:!!prior};
  }finally{lock.releaseLock();}
}


// Shared server-side daily concept MCQ bank. Forty questions are stored once per
// plan date/day/topic; each student receives randomized, non-repeating batches.
const GEMINI_MCQ_POOL_SHEET_="GEMINI_MCQ_POOL";
const GEMINI_MCQ_CLAIMS_SHEET_="GEMINI_MCQ_CLAIMS";
function geminiMcqContextFromArgs_(args){
  // Accept the canonical Apps Script args array and the equivalent direct or
  // wrapped object forms used by older scheduler deployments/proxies.
  let value=args;
  if(Array.isArray(value))value=value[0];
  if(value&&typeof value==="object"&&!Array.isArray(value)){
    if(value.context&&typeof value.context==="object")value=value.context;
    else if(value.mcqContext&&typeof value.mcqContext==="object")value=value.mcqContext;
    else if(Array.isArray(value.args)&&value.args[0]&&typeof value.args[0]==="object")value=value.args[0];
  }
  return value&&typeof value==="object"&&!Array.isArray(value)?value:{};
}
function geminiMcqPoolKey_(ctx){
  const c=geminiMcqContextFromArgs_(ctx);
  const date=String(c.date||c.planDate||"").trim();
  const revisionDate=String(c.revisionDate||c.revision_date||date).trim();
  const subject=String(c.subject||"").trim();
  const rawDay=c.day;
  // Daily banks are planner-bound. A missing day must never become a
  // synthetic Current Affairs bank or be inferred from browser input.
  const day=(rawDay===undefined||rawDay===null||String(rawDay).trim()==="")?NaN:Number(rawDay);
  const focus=String(c.focus||"").trim();
  const failures=[];
  if(!isRealIsoDate_(date))failures.push("date");
  if(!isRealIsoDate_(revisionDate))failures.push("revisionDate");
  if(!Number.isInteger(day)||day<1||day>108)failures.push("day");
  if(!subject)failures.push("subject");
  if(!focus)failures.push("focus");
  if(failures.length)throw new Error("Invalid shared MCQ context; invalid fields: "+failures.join(", ")+".");
  const raw=["difficulty-bank-v6",revisionDate,date,String(day),subject,focus].join("|");
  const digest=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,raw,Utilities.Charset.UTF_8);
  return digest.map(b=>((b+256)%256).toString(16).padStart(2,"0")).join("");
}
function geminiMcqPoolSheet_(){const ss=getDatabase();let sh=ss.getSheetByName(GEMINI_MCQ_POOL_SHEET_);if(!sh){sh=ss.insertSheet(GEMINI_MCQ_POOL_SHEET_);sh.appendRow(["PoolKey","QuestionIndex","QuestionJson","CreatedAt"]);sh.setFrozenRows(1);}return sh;}
function geminiMcqCreatedDateIst_(value){
  if(value instanceof Date&&Number.isFinite(value.getTime()))return Utilities.formatDate(value,"Asia/Kolkata","yyyy-MM-dd");
  const text=String(value||"").trim();
  if(/^\d{4}-\d{2}-\d{2}$/.test(text))return text;
  const parsed=new Date(text);return Number.isFinite(parsed.getTime())?Utilities.formatDate(parsed,"Asia/Kolkata","yyyy-MM-dd"):"";
}
function geminiMcqRowIsCurrentRevision_(row,ctx){
  const revision=String((ctx||{}).revisionDate||(ctx||{}).date||"");
  return isRealIsoDate_(revision)&&geminiMcqCreatedDateIst_(row&&row[3])===revision;
}
function geminiMcqClaimsSheet_(){
  const ss=getDatabase();let sh=ss.getSheetByName(GEMINI_MCQ_CLAIMS_SHEET_);
  if(!sh){sh=ss.insertSheet(GEMINI_MCQ_CLAIMS_SHEET_);sh.appendRow(["UserId","PoolKey","QuestionIndexesJson","CreatedAt","RequestId"]);sh.setFrozenRows(1);}
  // Backward-compatible schema extension: existing claim rows remain valid.
  if(sh.getLastColumn()<5)sh.getRange(1,5).setValue("RequestId");
  return sh;
}
function getGeminiMcqPool_(user,args){
  if(!user||!/^[0-9]+$/.test(String(user.id||"")))throw new Error("Verified student identity required.");
  const ctx=args&&args[0]||{};
  // Validate the planner-bound context before the empty-sheet fast path.
  const key=geminiMcqPoolKey_(ctx);
  const sh=geminiMcqPoolSheet_(),last=sh.getLastRow();
  if(last<2)return {ok:true,exists:false,count:0};
  // The background scheduler asks for the exact revision it is preparing.
  // Do not resolve to the currently active student bank here, or yesterday's
  // published bank would make today's new revision appear already complete.
  const allRows=sh.getRange(2,1,last-1,4).getValues();
  // A matching legacy/stale key must not make today's bank appear full.
  // Only rows whose CreatedAt date equals the requested IST revision date count.
  const rows=allRows.filter(r=>String(r[0])===key&&geminiMcqRowIsCurrentRevision_(r,ctx));
  const difficultyCounts={Hard:0,Easy:0,"UPSC-level":0};
  const categoryCounts={"UPSC PYQ EASY":0,"UPSC PYQ HARD":0,"UPSC 2027 EXPECTED LEVEL":0};
  rows.forEach(r=>{try{const q=JSON.parse(String(r[2]||"{}"));const category=geminiMcqCanonicalCategory_(q.upscCategory);const bucket=geminiMcqDifficultyBucketForCategory_(category);if(bucket)difficultyCounts[bucket]++;if(Object.prototype.hasOwnProperty.call(categoryCounts,category))categoryCounts[category]++;}catch(_){}});
  return {ok:true,exists:rows.length===40,count:rows.length,difficultyCounts,categoryCounts};
}
function geminiMcqQuestionFingerprint_(question){
  const stem=String(question&&question.stem||"").normalize("NFKC").toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu," ").trim().replace(/\s+/g," ");
  return stem;
}
function geminiMcqValidateQuestion_(q,index,strictKeys){
  const required=["stem","options","correctIndex","concept","conceptTag","syllabusArea","difficulty","upscCategory","explanation","distractorMisconceptions"];
  const label="Question "+(Number(index)+1);
  if(!q||typeof q!=="object"||Array.isArray(q))throw new Error(label+" must be a JSON object.");
  if(strictKeys!==false){const keys=Object.keys(q);if(keys.length!==10||required.some(k=>!Object.prototype.hasOwnProperty.call(q,k))||keys.some(k=>required.indexOf(k)<0))throw new Error(label+" must contain exactly the ten required properties.");}
  if(typeof q.stem!=="string"||!q.stem.trim())throw new Error(label+" has an empty stem.");
  if(!Array.isArray(q.options)||q.options.length!==4||q.options.some(x=>typeof x!=="string"||!x.trim())||new Set(q.options.map(x=>x.trim().toLowerCase())).size!==4)throw new Error(label+" must have four distinct non-empty options.");
  if(!Number.isInteger(q.correctIndex)||q.correctIndex<0||q.correctIndex>3)throw new Error(label+" has an invalid correctIndex.");
  ["concept","conceptTag","syllabusArea","difficulty","explanation"].forEach(k=>{if(typeof q[k]!=="string"||!q[k].trim())throw new Error(label+" has an empty "+k+".");});
  if(!Array.isArray(q.distractorMisconceptions)||q.distractorMisconceptions.length!==4||q.distractorMisconceptions.some(x=>typeof x!=="string"||!x.trim()))throw new Error(label+" must contain four non-empty distractorMisconceptions.");
  const category=geminiMcqCanonicalCategory_(q.upscCategory);
  if(["HARD","EASY","UPSC PYQ EASY","UPSC PYQ HARD","UPSC 2027 EXPECTED LEVEL"].indexOf(category)<0)throw new Error(label+" has an unsupported UPSC category.");
  return category;
}
function geminiMcqValidateBank_(questions){
  if(!Array.isArray(questions)||questions.length!==40)throw new Error("A daily GS bank must contain exactly 40 questions.");
  const categories={HARD:0,EASY:0,"UPSC PYQ EASY":0,"UPSC PYQ HARD":0,"UPSC 2027 EXPECTED LEVEL":0},seen=new Set();
  questions.forEach((q,i)=>{const category=geminiMcqValidateQuestion_(q,i,true);categories[category]++;const fp=geminiMcqQuestionFingerprint_(q);if(!fp||seen.has(fp))throw new Error("Duplicate or empty question stem at question "+(i+1)+".");seen.add(fp);});
  Object.keys(categories).forEach(k=>{if(categories[k]!==8)throw new Error("Category distribution invalid: "+k+" must contain exactly 8 questions; found "+categories[k]+".");});
  return {count:40,categoryCounts:categories,difficultyCounts:{Easy:8,Hard:8,"UPSC-level":24}};
}
function diagnoseDailyGsBank_(user,args){
  requireAdmin_(user);
  const ctx=args&&args[0]||{},date=String(ctx.date||""),day=Number(ctx.day);
  if(!isRealIsoDate_(date)||!Number.isInteger(day)||day<1||day>108)throw new Error("A valid planner date and day (1–108) are required for the GS bank diagnostic.");
  const pool=geminiMcqPoolSheet_(),last=pool.getLastRow(),all=last>1?pool.getRange(2,1,last-1,4).getValues():[];
  const key=geminiMcqActivePoolKeyForContext_({date,day}),matching=key?all.filter(r=>String(r[0])===key):[];
  const categories={HARD:0,EASY:0,"UPSC PYQ EASY":0,"UPSC PYQ HARD":0,"UPSC 2027 EXPECTED LEVEL":0},indexes=new Set();let malformed=0,duplicateIndexes=0,duplicateStems=0;const stems=new Set();
  matching.forEach(r=>{const ix=Number(r[1]);if(!Number.isInteger(ix)||ix<0||ix>=40||indexes.has(ix))duplicateIndexes++;indexes.add(ix);try{const q=JSON.parse(String(r[2]||"{}"));const c=geminiMcqCanonicalCategory_(q.upscCategory);if(Object.prototype.hasOwnProperty.call(categories,c))categories[c]++;geminiMcqValidateQuestion_(q,ix,false);const fp=geminiMcqQuestionFingerprint_(q);if(stems.has(fp))duplicateStems++;stems.add(fp);}catch(_){malformed++;}});
  const registry=geminiMcqRegistrySheet_(),regLast=registry.getLastRow(),registryRows=regLast>1?registry.getRange(2,1,regLast-1,9).getValues().filter(r=>geminiMcqRegistryDateKey_(r[2])===date&&Number(r[3])===day):[];
  const activeRows=registryRows.filter(r=>String(r[7]).toUpperCase()==="ACTIVE");
  const claims=geminiMcqClaimsSheet_(),claimLast=claims.getLastRow(),claimRows=claimLast>1?claims.getRange(2,1,claimLast-1,Math.max(5,claims.getLastColumn())).getValues().filter(r=>key&&String(r[1])===key):[];
  const validCounts=Object.values(categories).every(n=>n===8),complete=!!key&&matching.length===40&&indexes.size===40&&duplicateIndexes===0&&duplicateStems===0&&malformed===0&&validCounts&&activeRows.length===1;
  return {ok:true,readOnly:true,date,day,poolKey:key||"",bankId:key?"mcq_"+key:"",status:complete?"HEALTHY":"NEEDS_ATTENTION",poolRows:matching.length,uniqueIndexes:indexes.size,malformedRows:malformed,duplicateIndexes,duplicateStems,categoryCounts:categories,registryRows:registryRows.length,activeRegistryRows:activeRows.length,claimRows:claimRows.length,complete,message:complete?"Published bank passes the five-category, row-index, question-schema and registry checks.":"Bank is not publish-ready. Review row, category, registry and question integrity counts; this diagnostic did not change data."};
}
function saveGeminiMcqPool_(user,args){
  if(!user||!/^[0-9]+$/.test(String(user.id||"")))throw new Error("Verified student identity required.");
  const ctx=geminiMcqContextFromArgs_(args),questions=args[1],expectedExisting=Number(args[2]),key=geminiMcqPoolKey_(ctx);
  if(!Array.isArray(questions)||questions.length!==40)throw new Error("A complete daily question bank must contain exactly 40 questions from one Gemini generation request.");
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  try{
    const sh=geminiMcqPoolSheet_(),last=sh.getLastRow();
    const sheetRows=last>1?sh.getRange(2,1,last-1,4).getValues():[];
    const matching=sheetRows.map((row,index)=>({row,sheetRow:index+2})).filter(x=>String(x.row[0])===key);
    const currentMatching=matching.filter(x=>geminiMcqRowIsCurrentRevision_(x.row,ctx));
    const staleMatching=matching.filter(x=>!geminiMcqRowIsCurrentRevision_(x.row,ctx));
    const existing=currentMatching.length;
    if(existing>=40)return {ok:true,created:false,count:existing};
    if(!Number.isInteger(expectedExisting)||expectedExisting!==existing)return {ok:true,created:false,stale:true,count:existing};

    // Keep the existing five-category question taxonomy and all previously
    // published daily banks. Only the incomplete staging rows for THIS exact
    // bank key are replaced after the new 40-question payload passes validation.
    const seenFingerprints=new Set();
    sheetRows.forEach(row=>{
      if(String(row[0])===key)return;
      try{const q=JSON.parse(String(row[2]||"{}"));const fp=geminiMcqQuestionFingerprint_(q);if(fp)seenFingerprints.add(fp);}catch(_){}
    });
    const bankValidation=geminiMcqValidateBank_(questions);
    const actual=bankValidation.difficultyCounts;
    const categoryActual=bankValidation.categoryCounts;
    questions.forEach((q,index)=>{
      const fp=geminiMcqQuestionFingerprint_(q);
      if(seenFingerprints.has(fp))throw new Error("Duplicate daily MCQ rejected: question "+(index+1)+" repeats a previously saved question stem. Generate a genuinely new question.");
      seenFingerprints.add(fp);
    });

    // Validation is complete. Replace only this unpublished staging key; all
    // earlier date banks and their historical question categories remain intact.
    matching.map(x=>x.sheetRow).sort((a,b)=>b-a).forEach(rowNumber=>sh.deleteRow(rowNumber));
    const rows=questions.map((q,i)=>[key,i,JSON.stringify(q),new Date()]);
    sh.getRange(sh.getLastRow()+1,1,rows.length,4).setValues(rows);
    SpreadsheetApp.flush();
    return {ok:true,created:true,count:40,difficultyCounts:actual,categoryCounts:categoryActual,replacedIncompleteRows:existing,staleDateRowsRemoved:staleMatching.length};
  }finally{lock.releaseLock();}
}
function importManualGeminiGsBank_(user,args){
  requireAdmin_(user);
  const ctx=args&&args[0]||{},questions=args&&args[1],title=String(args&&args[2]||"Daily GS Practice").trim(),sourceFile=String(args&&args[3]||"Excel import").slice(0,180);
  if(!isRealIsoDate_(String(ctx.date||""))||!isRealIsoDate_(String(ctx.revisionDate||""))||!Number.isInteger(Number(ctx.day))||Number(ctx.day)<1||Number(ctx.day)>108||!String(ctx.subject||"").trim()||!String(ctx.focus||"").trim())throw new Error("Manual GS import requires a valid planner date, revision date, day, subject and focus.");
  const validation=geminiMcqValidateBank_(questions);
  const key=geminiMcqPoolKey_(ctx),pool=geminiMcqPoolSheet_();
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  let replaced=0;
  try{
    const last=pool.getLastRow(),all=last>1?pool.getRange(2,1,last-1,4).getValues():[];
    const matching=all.map((row,i)=>({row,sheetRow:i+2})).filter(x=>String(x.row[0])===key&&geminiMcqRowIsCurrentRevision_(x.row,ctx));
    // Same planner date/revision is a deliberate replacement: the latest validated
    // JSON is authoritative. Keep the stable PoolKey so registry routing remains intact.
    const seen=new Set();
    all.forEach(row=>{if(String(row[0])===key)return;try{const q=JSON.parse(String(row[2]||"{}")),fp=geminiMcqQuestionFingerprint_(q);if(fp)seen.add(fp);}catch(_){}});
    questions.forEach((q,i)=>{const fp=geminiMcqQuestionFingerprint_(q);if(seen.has(fp))throw new Error("Duplicate daily MCQ rejected: question "+(i+1)+" repeats a question in another saved bank.");seen.add(fp);});
    const backup=matching.map(x=>x.row);
    matching.map(x=>x.sheetRow).sort((a,b)=>b-a).forEach(row=>pool.deleteRow(row));
    const rows=questions.map((q,i)=>[key,i,JSON.stringify(q),new Date()]);
    const start=pool.getLastRow()+1;
    try{
      pool.getRange(start,1,rows.length,4).setValues(rows);SpreadsheetApp.flush();
      const check=pool.getRange(start,1,rows.length,4).getValues();
      if(check.length!==40||check.some((r,i)=>String(r[0])!==key||Number(r[1])!==i||!String(r[2]||"")))throw new Error("Replacement bank read-back verification failed.");
    }catch(writeError){
      const end=pool.getLastRow();if(end>=start)pool.getRange(start,1,end-start+1,4).clearContent();
      if(backup.length){const restoreAt=pool.getLastRow()+1;pool.getRange(restoreAt,1,backup.length,4).setValues(backup);}
      SpreadsheetApp.flush();throw new Error("Daily GS replacement failed; the previous questions were restored. "+String(writeError.message||writeError));
    }
    replaced=backup.length;
  }finally{lock.releaseLock();}
  const activation=activateGeminiMcqPool_([ctx]);
  return {ok:true,created:replaced===0,replaced:replaced>0,replacedRows:replaced,activated:true,count:40,date:ctx.date,revisionDate:ctx.revisionDate,day:Number(ctx.day),title,sourceFile,bankId:activation.active.bankId,categoryCounts:validation.categoryCounts,difficultyCounts:validation.difficultyCounts,mode:"manual-excel",claimRecordsPreserved:true};
}

function geminiExpectedBatchMix_(existingCount){
  const position=Number(existingCount);
  if(!Number.isInteger(position)||position<0||position>40)throw new Error("Invalid daily MCQ bank position.");
  return {Hard:8,Easy:8,"UPSC-level":24};
}
function geminiMcqPoolStats_(rows){
  const counts={Hard:0,Easy:0,"UPSC-level":0},categories={HARD:0,EASY:0,"UPSC PYQ EASY":0,"UPSC PYQ HARD":0,"UPSC 2027 EXPECTED LEVEL":0};
  rows.forEach(r=>{try{
    const q=JSON.parse(String(r[2]||"{}")),category=geminiMcqCanonicalCategory_(q.upscCategory);
    if(Object.prototype.hasOwnProperty.call(categories,category))categories[category]++;
    const bucket=geminiMcqDifficultyBucketForCategory_(category);
    if(bucket)counts[bucket]++;
  }catch(_){}});
  const categoryComplete=Object.values(categories).every(n=>n===8);
  return {count:rows.length,difficultyCounts:counts,categoryCounts:categories,complete:rows.length===40&&counts.Hard===8&&counts.Easy===8&&counts["UPSC-level"]===24&&categoryComplete};
}
function activateGeminiMcqPool_(args){
  const ctx=args&&args[0]||{},key=geminiMcqPoolKey_(ctx),lock=LockService.getScriptLock();lock.waitLock(10000);
  try{
    const sh=geminiMcqPoolSheet_(),last=sh.getLastRow(),rows=last>1?sh.getRange(2,1,last-1,4).getValues().filter(r=>String(r[0])===key):[];
    const stats=geminiMcqPoolStats_(rows);
    if(!geminiMcqRowsAreComplete_(rows)||!stats.complete)throw new Error("Cannot activate an incomplete daily bank. A complete validated 40-question bank with 8 Easy, 8 Hard, 8 UPSC PYQ Easy, 8 UPSC PYQ Hard and 8 UPSC 2027 expected-level questions is required.");
    const mapping=geminiMcqUpsertRegistry_(ctx,key,false);
    return {ok:true,activated:true,active:mapping,...stats};
  }finally{lock.releaseLock();}
}
// Durable date/day -> immutable bank mapping. PoolKey remains the immutable
// bank identifier so existing student claim rows continue to work unchanged.
const GEMINI_MCQ_REGISTRY_SHEET_="GEMINI_MCQ_BANK_REGISTRY";
function geminiMcqRegistrySheet_(){
  const ss=getDatabase();let sh=ss.getSheetByName(GEMINI_MCQ_REGISTRY_SHEET_);
  if(!sh){sh=ss.insertSheet(GEMINI_MCQ_REGISTRY_SHEET_);sh.appendRow(["BankId","PoolKey","PlanDate","Day","RevisionDate","Subject","Focus","Status","ActivatedAt"]);sh.setFrozenRows(1);}
  return sh;
}
function geminiMcqRegistryDateKey_(value){
  if(value instanceof Date&&!isNaN(value.getTime())){
    let timezone="Asia/Kolkata";
    try{const ss=getDatabase();if(ss&&typeof ss.getSpreadsheetTimeZone==="function")timezone=ss.getSpreadsheetTimeZone()||timezone;}catch(_){}
    try{return Utilities.formatDate(value,timezone,"yyyy-MM-dd");}catch(_){return Utilities.formatDate(value,"Asia/Kolkata","yyyy-MM-dd");}
  }
  const text=String(value==null?"":value).trim();
  if(/^\d{4}-\d{2}-\d{2}$/.test(text))return text;
  // Accept a date-time string returned by Sheets integrations, but never
  // reinterpret arbitrary locale-formatted text as a planner date.
  const iso=text.match(/^(\d{4}-\d{2}-\d{2})T/);
  return iso?iso[1]:"";
}
function geminiMcqUpsertRegistry_(ctx,key,legacy){
  const c=ctx||{},date=String(c.date||""),day=Number(c.day);
  if(!isRealIsoDate_(date)||!Number.isInteger(day)||day<0||day>108||!isRealIsoDate_(String(c.revisionDate||date)))throw new Error("A valid daily revision date and day are required to map a published MCQ bank.");
  const sh=geminiMcqRegistrySheet_(),last=sh.getLastRow(),rows=last>1?sh.getRange(2,1,last-1,9).getValues():[],now=new Date();
  // A bank can be active for only one planner date/day. Archive previous
  // revisions for that same slot without deleting their questions or claims.
  rows.forEach((r,i)=>{if(geminiMcqRegistryDateKey_(r[2])===date&&Number(r[3])===day&&String(r[1])!==key&&String(r[7]).toUpperCase()==="ACTIVE")sh.getRange(i+2,8).setValue("ARCHIVED");});
  const matching = [];
  rows.forEach((r,i)=>{ if(String(r[1])===key&&geminiMcqRegistryDateKey_(r[2])===date&&Number(r[3])===day) matching.push(i+2); });
  const record=["mcq_"+key,key,date,day,String(c.revisionDate||""),String(c.subject||""),String(c.focus||""),"ACTIVE",now];
  if(matching.length){
    const keep=matching[matching.length-1];
    sh.getRange(keep,1,1,9).setValues([record]);
    matching.slice(0,-1).sort((a,b)=>b-a).forEach(r=>sh.deleteRow(r));
  } else sh.appendRow(record);
  SpreadsheetApp.flush();
  const verify=sh.getDataRange().getValues().slice(1).filter(r=>String(r[1])===key&&geminiMcqRegistryDateKey_(r[2])===date&&Number(r[3])===day&&String(r[7]).toUpperCase()==="ACTIVE");
  if(verify.length!==1)throw new Error("MCQ registry upsert verification failed; no bank data or claims were deleted.");
  return {bankId:record[0],poolKey:key,planDate:date,day,status:"ACTIVE",registryRows:1,deduplicatedRows:Math.max(0,matching.length-1),legacyRecovered:legacy===true};
}
function geminiMcqActivePoolKeyForContext_(ctx){
  const c=ctx||{},date=String(c.date||""),day=Number(c.day);
  if(!isRealIsoDate_(date)||!Number.isInteger(day)||day<0||day>108)return "";
  const sh=geminiMcqRegistrySheet_(),last=sh.getLastRow();if(last<2)return "";
  const rows=sh.getRange(2,1,last-1,9).getValues();
  const matches=rows.filter(r=>geminiMcqRegistryDateKey_(r[2])===date&&Number(r[3])===day&&String(r[7]).toUpperCase()==="ACTIVE");
  if(matches.length!==1)return "";
  return String(matches[0][1]||"");
}

function geminiMcqRowsAreComplete_(rows){
  if(!Array.isArray(rows)||rows.length!==40)return false;
  const indexes=rows.map(r=>Number(r[1])).sort((a,b)=>a-b);
  if(indexes.some((n,i)=>!Number.isInteger(n)||n!==i))return false;
  const stats=geminiMcqPoolStats_(rows);
  if(!stats.complete)return false;
  try{const seen=new Set();return rows.every((r,i)=>{const q=JSON.parse(String(r[2]||"{}"));geminiMcqValidateQuestion_(q,i,true);const fp=geminiMcqQuestionFingerprint_(q);if(!fp||seen.has(fp))return false;seen.add(fp);return true;});}catch(_){return false;}
}
function geminiMcqResolvePublishedPoolKey_(ctx,allRows){
  const c=ctx||{},rows=Array.isArray(allRows)?allRows:[];
  const byKey=new Map();rows.forEach(r=>{const k=String(r[0]||"");if(!k)return;if(!byKey.has(k))byKey.set(k,[]);byKey.get(k).push(r);});
  // Exact durable planner mapping always wins. Never use a global active pointer.
  const mappedKey=geminiMcqActivePoolKeyForContext_(c);
  if(mappedKey&&geminiMcqRowsAreComplete_(byKey.get(mappedKey)||[]))return mappedKey;
  // Exact key is accepted only when the request carries the complete context.
  let requestedKey="";try{requestedKey=geminiMcqPoolKey_(c);}catch(_){}
  if(requestedKey&&geminiMcqRowsAreComplete_(byKey.get(requestedKey)||[])){
    geminiMcqUpsertRegistry_(c,requestedKey,false);return requestedKey;
  }
  // One-time migration for pre-registry spreadsheets: only migrate when there
  // is exactly one complete bank AND the registry has no mappings at all.
  // Once any mapping exists, an unmapped date never inherits another date's bank.
  const completeKeys=Array.from(byKey.entries()).filter(([,bankRows])=>geminiMcqRowsAreComplete_(bankRows)).map(([key])=>key);
  const registry=geminiMcqRegistrySheet_(),registryLast=registry.getLastRow();
  if(registryLast<=1&&completeKeys.length===1&&isRealIsoDate_(String(c.date||""))&&Number.isInteger(Number(c.day))&&Number(c.day)>=0&&Number(c.day)<=108){
    const key=completeKeys[0];geminiMcqUpsertRegistry_(c,key,true);return key;
  }
  return "";
}

/**
 * Student-facing, spreadsheet-only MCQ delivery.
 * Reads the already-saved GEMINI_MCQ_POOL; it contains no Gemini, Netlify,
 * scheduler, generation, preparation, or activation calls.
 */
function geminiMcqCanonicalCategory_(value){
  return String(value==null?"":value).normalize("NFKC").trim().toUpperCase().replace(/\s+/g," ");
}
function geminiMcqDifficultyBucketForCategory_(category){
  const value=geminiMcqCanonicalCategory_(category);
  if(value==="EASY")return "Easy";
  if(value==="HARD")return "Hard";
  if(value==="UPSC PYQ EASY"||value==="UPSC PYQ HARD"||value==="UPSC 2027 EXPECTED LEVEL")return "UPSC-level";
  return "";
}
function geminiMcqSetDifficultyCounts_(questions){
  const counts={Easy:0,Hard:0,"UPSC-level":0};
  (Array.isArray(questions)?questions:[]).forEach(q=>{
    const bucket=geminiMcqDifficultyBucketForCategory_(q&&q.upscCategory);
    if(bucket)counts[bucket]++;
  });
  return counts;
}
function readDailyMcqBatch_(user,args){
  if(!user||!/^[0-9]+$/.test(String(user.id||"")))throw new Error("Verified student identity required.");
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  try{
  const ctx=args&&args[0]||{},pool=geminiMcqPoolSheet_(),last=pool.getLastRow();
  if(last<2)return {ok:true,ready:false,preparing:false,bankCount:0,required:10,completed:0,remaining:40,reason:"pool_empty",message:"The spreadsheet question bank is empty. Student retrieval did not start generation."};
  const allRows=pool.getRange(2,1,last-1,4).getValues();
  const byKey=new Map();
  allRows.forEach(row=>{const key=String(row[0]||"").trim();if(!key)return;if(!byKey.has(key))byKey.set(key,[]);byKey.get(key).push(row);});
  const complete=[];
  byKey.forEach((rows,key)=>{if(geminiMcqRowsAreComplete_(rows))complete.push({key,rows});});
  // Resolve exclusively through the date/day registry (or its one-time safe
  // legacy migration). Never select a bank merely because it is the only one.
  const key=geminiMcqResolvePublishedPoolKey_(ctx,allRows);
  const selected=key?complete.find(x=>x.key===key):null;
  if(!selected){
    const visible=Array.from(byKey.values()).reduce((n,rows)=>n+rows.length,0);
    return {ok:true,ready:false,preparing:false,bankCount:0,spreadsheetRows:allRows.length,completeBankCount:complete.length,required:10,completed:0,remaining:40,reason:complete.length?"date_day_mapping_missing":"no_complete_bank",message:complete.length?"A complete bank exists, but no published bank is mapped to this planner date and day. No other date's bank was selected and Gemini was not triggered.":"No complete validated 40-question bank was found in GEMINI_MCQ_POOL. Student retrieval did not start generation.",visibleRows:visible};
  }
  const rows=selected.rows.slice().sort((a,b)=>Number(a[1])-Number(b[1]));
  const claims=geminiMcqClaimsSheet_(),claimLast=claims.getLastRow();
  const allClaims=claimLast>1?claims.getRange(2,1,claimLast-1,Math.max(5,claims.getLastColumn())).getValues().filter(r=>String(r[1])===key):[];
  const requestId=String(ctx.requestId||"").trim();
  if(requestId&&!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId))throw new Error("Invalid MCQ claim request ID.");
  if(requestId){
    const prior=allClaims.find(r=>String(r[0])===String(user.id)&&String(r[4]||"")===requestId);
    if(prior){
      const indexes=JSON.parse(String(prior[2]||"[]"));
      if(!Array.isArray(indexes)||indexes.length!==10||indexes.some(n=>!Number.isInteger(Number(n))||Number(n)<0||Number(n)>=40))throw new Error("The saved idempotent MCQ claim is invalid. Ask an administrator to inspect the claim sheet.");
      const claimed= indexes.map(Number),claimedRows=claimed.map(index=>rows.find(row=>Number(row[1])===index));
      if(claimedRows.some(row=>!row))throw new Error("The saved MCQ claim references a missing bank question.");
      const claimedQuestions=claimedRows.map(row=>JSON.parse(String(row[2]||"{}")));
      const mix=geminiMcqSetDifficultyCounts_(claimedQuestions),cats={"UPSC PYQ EASY":0,"UPSC PYQ HARD":0,"UPSC 2027 EXPECTED LEVEL":0};
      claimedQuestions.forEach(q=>{const category=geminiMcqCanonicalCategory_(q.upscCategory);
        if(Object.prototype.hasOwnProperty.call(cats,category))cats[category]++;});
      if(mix.Easy!==2||mix.Hard!==2||mix["UPSC-level"]!==6||Object.values(cats).some(n=>n!==2))throw new Error("The saved MCQ claim does not match the required five-category mix.");
      const priorStudentClaims=allClaims.filter(r=>String(r[0])===String(user.id));
      const priorPosition=priorStudentClaims.findIndex(r=>String(r[4]||"")===requestId);
      return {ok:true,ready:true,preparing:false,questions:claimedQuestions,bankCount:40,completed:Math.min(40,((priorPosition%4)+1)*10),remaining:Math.max(0,30-((priorPosition%4)*10)),total:40,setNumber:priorPosition+1,cycleSetNumber:(priorPosition%4)+1,cycleNumber:Math.floor(priorPosition/4)+1,setDifficultyCounts:mix,setCategoryCounts:cats,difficultyCounts:geminiMcqPoolStats_(rows).difficultyCounts,source:"GEMINI_MCQ_POOL",bankId:"mcq_"+key,reusable:true,duplicateClaim:true};
    }
  }
  const globalUse=new Map(),studentClaims=[];
  allClaims.forEach(r=>{
    let indexes;try{indexes=JSON.parse(String(r[2]||"[]"));}catch(_){throw new Error("A saved MCQ claim record is unreadable. No new questions were claimed; ask an administrator to inspect the claim sheet.");}
    if(!Array.isArray(indexes)||indexes.length!==10)throw new Error("A saved MCQ claim does not contain exactly 10 indexes. No new questions were claimed.");
    const normalized=indexes.map(Number);
    if(normalized.some(n=>!Number.isInteger(n)||n<0||n>=40)||new Set(normalized).size!==10)throw new Error("A saved MCQ claim contains invalid or duplicate indexes. No new questions were claimed.");
    normalized.forEach(index=>globalUse.set(index,(globalUse.get(index)||0)+1));
    if(String(r[0])===String(user.id))studentClaims.push(normalized);
  });
  // Each student gets unlimited 10-question sets from the same immutable 40-row
  // bank. A four-set cycle covers all 40 without repeats; the next cycle starts
  // again from the same bank. Other students' claims never reduce availability.
  const cyclePosition=studentClaims.length%4,cycleStart=studentClaims.length-cyclePosition;
  const used=new Set(studentClaims.slice(cycleStart).flat());
  const bankStats=geminiMcqPoolStats_(rows),bankMix=bankStats.difficultyCounts;
  if(!bankStats.complete)throw new Error("The published question bank does not meet the exact five-category 40-question distribution. No questions were claimed.");
  const batchNumber=cyclePosition;
  const categoryTargets={"Easy":2,"Hard":2,"UPSC PYQ EASY":2,"UPSC PYQ HARD":2,"UPSC 2027 EXPECTED LEVEL":2};
  const selectedRows=[];
  Object.keys(categoryTargets).forEach(category=>{
    const candidates=rows.filter(row=>!used.has(Number(row[1]))&&!selectedRows.some(x=>Number(x[1])===Number(row[1]))&&(()=>{try{const q=JSON.parse(String(row[2]||"{}"));const actual=geminiMcqCanonicalCategory_(q.upscCategory);
      return category==="Easy"?actual==="EASY":category==="Hard"?actual==="HARD":actual===geminiMcqCanonicalCategory_(category);}catch(_){return false;}})());
    const groups=new Map();candidates.forEach(row=>{const count=globalUse.get(Number(row[1]))||0;if(!groups.has(count))groups.set(count,[]);groups.get(count).push(row);});
    const ordered=[];Array.from(groups.keys()).sort((a,b)=>a-b).forEach(count=>{const group=groups.get(count);for(let i=group.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[group[i],group[j]]=[group[j],group[i]];}ordered.push(...group);});
    if(ordered.length<categoryTargets[category])throw new Error("The saved question bank cannot fill the next set: two questions are required from each of the five categories without repeats.");
    selectedRows.push(...ordered.slice(0,categoryTargets[category]));
  });
  for(let i=selectedRows.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[selectedRows[i],selectedRows[j]]=[selectedRows[j],selectedRows[i]];}
  if(selectedRows.length!==10)throw new Error("The spreadsheet did not yield exactly 10 questions; no claim was saved.");
  // Validate payloads before writing the student's claim.
  const questions=selectedRows.map(row=>JSON.parse(String(row[2]||"{}")));
  if(questions.some(q=>!q||typeof q.stem!=="string"||!Array.isArray(q.options)||q.options.length!==4||!Number.isInteger(q.correctIndex)||typeof q.explanation!=="string"))throw new Error("A saved spreadsheet question failed validation; no claim was saved.");
  const deliveredMix={Hard:0,Easy:0,"UPSC-level":0},deliveredCategories={"UPSC PYQ EASY":0,"UPSC PYQ HARD":0,"UPSC 2027 EXPECTED LEVEL":0};
  const categoryDerivedMix=geminiMcqSetDifficultyCounts_(questions);
  Object.keys(deliveredMix).forEach(k=>deliveredMix[k]=categoryDerivedMix[k]);
  questions.forEach(q=>{const category=geminiMcqCanonicalCategory_(q.upscCategory);
    if(Object.prototype.hasOwnProperty.call(deliveredCategories,category))deliveredCategories[category]++;});
  if(deliveredMix.Easy!==2||deliveredMix.Hard!==2||deliveredMix["UPSC-level"]!==6||Object.values(deliveredCategories).some(n=>n!==2))throw new Error("The selected student set failed distribution validation. Expected EASY=2, HARD=2, UPSC PYQ EASY=2, UPSC PYQ HARD=2, UPSC 2027 EXPECTED LEVEL=2; observed "+JSON.stringify({easy:deliveredMix.Easy,hard:deliveredMix.Hard,upscLevel:deliveredMix["UPSC-level"],categories:deliveredCategories})+". No claim was saved.");
  // Claim only after every payload and category assertion has passed. RequestId
  // makes a retry after a lost HTTP response return this exact same batch.
  claims.appendRow([String(user.id),key,JSON.stringify(selectedRows.map(row=>Number(row[1]))),new Date(),requestId]);
  SpreadsheetApp.flush();
  const absoluteSetNumber=studentClaims.length+1;
  return {ok:true,ready:true,preparing:false,questions,bankCount:40,completed:used.size+10,remaining:Math.max(0,30-used.size),total:40,setNumber:absoluteSetNumber,cycleSetNumber:batchNumber+1,cycleNumber:Math.floor(studentClaims.length/4)+1,setDifficultyCounts:deliveredMix,setCategoryCounts:deliveredCategories,difficultyCounts:bankMix,source:"GEMINI_MCQ_POOL",bankId:"mcq_"+key,reusable:true};  }finally{lock.releaseLock();}
}

/** Admin-only reset of one student’s claims for a published planner bank.
 * Question rows, other students’ claims, scores and Error Lab records are untouched.
 */
function resetDailyMcqProgress_(user,args){
  requireAdmin_(user);
  const x=args&&args[0]||{},studentId=String(x.studentId||"").trim(),date=String(x.date||"").trim(),day=Number(x.day);
  if(!/^[0-9]+$/.test(studentId))throw new Error("Enter a valid numeric Telegram student ID.");
  if(!isRealIsoDate_(date)||!Number.isInteger(day)||day<1||day>108)throw new Error("A valid planner date and day (1–108) are required.");
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  try{
    const pool=geminiMcqPoolSheet_(),last=pool.getLastRow(),allRows=last>1?pool.getRange(2,1,last-1,4).getValues():[];
    const key=geminiMcqResolvePublishedPoolKey_({date,day},allRows);
    if(!key)throw new Error("No unambiguous complete published question bank is mapped to this planner date and day. No progress was changed.");
    const claims=geminiMcqClaimsSheet_(),claimLast=claims.getLastRow();
    if(claimLast<2)return {ok:true,reset:true,studentId,date,day,bankKey:key,claimsRemoved:0,questionsReset:0,message:"This student has no saved claims for this bank."};
    const values=claims.getRange(2,1,claimLast-1,4).getValues(),deleteRows=[];let questionsReset=0;
    values.forEach((row,i)=>{if(String(row[0])===studentId&&String(row[1])===key){deleteRows.push(i+2);try{const indexes=JSON.parse(String(row[2]||"[]"));if(Array.isArray(indexes))questionsReset+=indexes.length;}catch(_){}}});
    deleteRows.sort((a,b)=>b-a).forEach(row=>claims.deleteRow(row));
    return {ok:true,reset:true,studentId,date,day,bankKey:key,claimsRemoved:deleteRows.length,questionsReset,message:`Reset ${questionsReset} claimed question(s) for student ${studentId}. The shared question bank was not changed.`};
  }finally{lock.releaseLock();}
}

function claimGeminiMcqBatch_(user,args){
  // Keep the legacy action as a compatibility alias. All student delivery now
  // uses the same complete-bank activation gate and five-category selector.
  return readDailyMcqBatch_(user,args);
}

// Durable scheduler checkpoint: retries continue after transient Gemini failures without
// flooding the provider. The Netlify scheduled function is the only caller.
const GEMINI_MCQ_LOG_SHEET_ = "GEMINI_MCQ_LOGS";
function geminiMcqLogSheet_(){
  const ss=getDatabase();let sh=ss.getSheetByName(GEMINI_MCQ_LOG_SHEET_);
  const headers=["Timestamp","PlanDate","Event","Status","QuestionsSaved","HttpStatus","DurationMs","Detail","GeminiModelUsed"];
  if(!sh){sh=ss.insertSheet(GEMINI_MCQ_LOG_SHEET_);sh.appendRow(headers);sh.setFrozenRows(1);}
  else {
    const width=Math.max(8,sh.getLastColumn());
    const existing=sh.getRange(1,1,1,width).getValues()[0].map(v=>String(v||"").trim());
    if(!existing.includes("GeminiModelUsed")){sh.getRange(1,width+1).setValue("GeminiModelUsed");}
    if(sh.getFrozenRows()<1)sh.setFrozenRows(1);
  }
  return sh;
}
function appendGeminiMcqLog_(args){
  const x=args&&args[0]||{},sh=geminiMcqLogSheet_();
  const clean=(v,n)=>String(v==null?"":v).replace(/[\\r\\n\\t]/g," ").slice(0,n);
  sh.appendRow([new Date(),clean(x.date,10),clean(x.event,60),clean(x.status,30),Math.max(0,Number(x.questionsSaved)||0),clean(x.httpStatus,12),Math.max(0,Number(x.durationMs)||0),clean(x.detail,500),clean(x.geminiModel||x.model,100)]);
  const last=sh.getLastRow();if(last>2001)sh.deleteRows(2,last-2000);
  return {ok:true};
}
function getGeminiMcqLogs_(user,args){
  requireAdmin_(user);
  const sh=geminiMcqLogSheet_(),last=sh.getLastRow();if(last<2)return {ok:true,logs:[]};
  const limit=Math.min(200,Math.max(1,Number(args&&args[0])||100));
  const start=Math.max(2,last-limit+1),values=sh.getRange(start,1,last-start+1,9).getValues();
  return {ok:true,logs:values.reverse().map(r=>({timestamp:r[0] instanceof Date?r[0].toISOString():String(r[0]),date:String(r[1]||""),event:String(r[2]||""),status:String(r[3]||""),questionsSaved:Number(r[4])||0,httpStatus:String(r[5]||""),durationMs:Number(r[6])||0,detail:String(r[7]||""),geminiModel:String(r[8]||"")}))};
}


// Central issue ledger for cross-feature failures. Never store credentials, request bodies,
// student answers, encrypted records or stack traces. Keep bounded diagnostic metadata only.
const SYSTEM_ISSUE_SHEET_ = "SYSTEM_ISSUE_LOG";
function systemIssueSheet_(){
  const ss=getDatabase();let sh=ss.getSheetByName(SYSTEM_ISSUE_SHEET_);
  const headers=["Timestamp","DateIST","Severity","Source","Stage","Action","Status","HttpStatus","RequestId","UserRef","Message","Resolved","ResolutionNote"];
  if(!sh){sh=ss.insertSheet(SYSTEM_ISSUE_SHEET_);sh.appendRow(headers);sh.setFrozenRows(1);}
  return sh;
}
function safeIssueText_(v,n){
  return String(v==null?"":v).replace(/(?:AIza[0-9A-Za-z_-]{20,}|Bearer\s+\S+|bot\d+:[A-Za-z0-9_-]+)/gi,"[REDACTED]")
    .replace(/(api[_-]?key|token|secret|password)\s*[:=]\s*[^\s,;]+/gi,"$1=[REDACTED]")
    .replace(/[\r\n\t]+/g," ").slice(0,n);
}
function appendSystemIssueLog_(args){
  const x=args&&args[0]||{},sh=systemIssueSheet_();
  const severity=["INFO","WARNING","ERROR","CRITICAL"].includes(String(x.severity||"").toUpperCase())?String(x.severity).toUpperCase():"ERROR";
  const date=Utilities.formatDate(new Date(),"Asia/Kolkata","yyyy-MM-dd");
  sh.appendRow([new Date(),date,severity,safeIssueText_(x.source,40),safeIssueText_(x.stage,80),safeIssueText_(x.action,100),safeIssueText_(x.status,30),safeIssueText_(x.httpStatus,12),safeIssueText_(x.requestId,80),safeIssueText_(x.userRef,80),safeIssueText_(x.message,700),false,""]);
  const last=sh.getLastRow();if(last>10001)sh.deleteRows(2,last-10000);
  return {ok:true};
}
function getSystemIssueLogs_(user,args){
  requireAdmin_(user);const sh=systemIssueSheet_(),last=sh.getLastRow(),limit=Math.min(300,Math.max(1,Number(args&&args[0])||100));
  if(last<2)return {ok:true,issues:[]};const start=Math.max(2,last-limit+1),rows=sh.getRange(start,1,last-start+1,13).getValues();
  return {ok:true,issues:rows.reverse().map((r,i)=>({row:last-i,timestamp:r[0] instanceof Date?r[0].toISOString():String(r[0]||""),date:String(r[1]||""),severity:String(r[2]||"ERROR"),source:String(r[3]||""),stage:String(r[4]||""),action:String(r[5]||""),status:String(r[6]||""),httpStatus:String(r[7]||""),requestId:String(r[8]||""),userRef:String(r[9]||""),message:String(r[10]||""),resolved:r[11]===true,resolutionNote:String(r[12]||"")}))};
}
function resolveSystemIssue_(user,args){
  requireAdmin_(user);const row=Math.floor(Number(args&&args[0]));if(row<2)throw new Error("Invalid issue row.");
  const sh=systemIssueSheet_();if(row>sh.getLastRow())throw new Error("Issue row not found.");
  sh.getRange(row,12,1,2).setValues([[true,safeIssueText_(args&&args[1],300)]]);return {ok:true};
}

// Per-key Gemini daily usage ledger. API keys are never stored; account slots/labels only.
const GEMINI_API_USAGE_SHEET_ = "GEMINI_API_USAGE_DAILY";
function geminiApiUsageSheet_(){
  const ss=getDatabase();let sh=ss.getSheetByName(GEMINI_API_USAGE_SHEET_);
  const headers=["Timestamp","DateIST","Event","AccountSlot","AccountLabel","Model","Status","HttpStatus","DurationMs","InputTokens","OutputTokens","TotalTokens","CacheMode","Detail"];
  if(!sh){sh=ss.insertSheet(GEMINI_API_USAGE_SHEET_);sh.appendRow(headers);sh.setFrozenRows(1);}
  return sh;
}
function appendGeminiApiUsage_(args){
  const x=args&&args[0]||{},sh=geminiApiUsageSheet_();
  const date=String(x.date||Utilities.formatDate(new Date(),"Asia/Kolkata","yyyy-MM-dd"));
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date))throw new Error("Invalid Gemini usage date.");
  const clean=(v,n)=>String(v==null?"":v).replace(/[\r\n\t]/g," ").slice(0,n);
  sh.appendRow([new Date(),date,clean(x.event,40),clean(x.accountSlot,40),clean(x.accountLabel,80),clean(x.model,100),clean(x.status,20),clean(x.httpStatus,12),Math.max(0,Number(x.durationMs)||0),Math.max(0,Number(x.inputTokens)||0),Math.max(0,Number(x.outputTokens)||0),Math.max(0,Number(x.totalTokens)||0),clean(x.cacheMode,40),clean(x.detail,300)]);
  const last=sh.getLastRow();if(last>10001)sh.deleteRows(2,last-10000);
  return {ok:true};
}
function getGeminiApiDailyUsage_(user,args){
  requireAdmin_(user);const date=String(args&&args[0]||Utilities.formatDate(new Date(),"Asia/Kolkata","yyyy-MM-dd"));
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date))throw new Error("Invalid Gemini usage date.");
  const sh=geminiApiUsageSheet_(),last=sh.getLastRow(),map={};
  if(last>1){const values=sh.getRange(2,1,last-1,14).getValues();for(const r of values){if(String(r[1]||"")!==date)continue;const slot=String(r[3]||"unknown"),key=slot;const a=map[key]||(map[key]={date,accountSlot:slot,accountLabel:String(r[4]||""),models:{},requests:0,successes:0,failures:0,inputTokens:0,outputTokens:0,totalTokens:0,quotaErrors:0,lastStatus:"",lastSeen:""});a.requests++;if(String(r[6])==="success")a.successes++;else a.failures++;a.inputTokens+=Number(r[9])||0;a.outputTokens+=Number(r[10])||0;a.totalTokens+=Number(r[11])||0;if(["429","RESOURCE_EXHAUSTED"].includes(String(r[7]))||/quota|rate.?limit/i.test(String(r[13]||"")))a.quotaErrors++;a.lastStatus=String(r[6]||"")+(r[7]?" / HTTP "+r[7]:"");a.lastSeen=r[0] instanceof Date?r[0].toISOString():String(r[0]||"");const model=String(r[5]||"unknown");a.models[model]=(a.models[model]||0)+1;}}
  return {ok:true,date,accounts:Object.values(map),quotaRemainingAvailable:false,note:"Gemini AI Studio does not expose a reliable per-API-key remaining-quota counter through generateContent. This report records observed requests, token usage and quota/rate-limit errors; check Google AI Studio for configured limits and remaining quota."};
}

function geminiMcqSchedulerState_(args){
  const date=String(args&&args[0]||"");
  if(!isRealIsoDate_(date))throw new Error("Invalid Gemini MCQ scheduler date.");
  const props=PropertiesService.getScriptProperties(),key="GEMINI_MCQ_SCHEDULER_"+date;
  let state={date,startedAt:0,nextAttemptAt:0,notified:false,attempts:0};
  try{const saved=JSON.parse(props.getProperty(key)||"{}");if(saved&&saved.date===date)state={...state,...saved};}catch(_){}
  return state;
}
function getGeminiMcqSchedulerState_(args){return {ok:true,state:geminiMcqSchedulerState_(args)};}
function saveGeminiMcqSchedulerState_(args){
  const date=String(args&&args[0]||""),patch=args&&args[1]||{};
  if(!isRealIsoDate_(date)||!patch||typeof patch!=="object")throw new Error("Invalid Gemini MCQ scheduler checkpoint.");
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  try{
    const state={...geminiMcqSchedulerState_([date]),...patch,date};
    state.startedAt=Math.max(0,Number(state.startedAt)||0);
    state.nextAttemptAt=Math.max(0,Number(state.nextAttemptAt)||0);
    state.attempts=Math.max(0,Math.floor(Number(state.attempts)||0));
    state.notified=state.notified===true;
    PropertiesService.getScriptProperties().setProperty("GEMINI_MCQ_SCHEDULER_"+date,JSON.stringify(state));
    return {ok:true,state};
  }finally{lock.releaseLock();}
}

// Gemini MCQ quota: shared across Netlify instances, per verified student, IST day.
// Reservations count against the limit while in flight; only successful generations
// are committed to used. Failed model attempts release their own reservation token.
function geminiMcqQuotaKey_(user) {
  const id=String(user&&user.id||"").trim();
  if(!/^[0-9]+$/.test(id))throw new Error("Verified student identity required for the Gemini daily quota.");
  const digest=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,id,Utilities.Charset.UTF_8);
  const hex=digest.map(b=>((b+256)%256).toString(16).padStart(2,"0")).join("");
  return "GEMINI_MCQ_DAILY_"+hex;
}
function geminiMcqQuotaDate_(){return Utilities.formatDate(new Date(),"Asia/Kolkata","yyyy-MM-dd");}
function readGeminiMcqQuotaState_(props,key,date){
  const raw=props.getProperty(key);let state={date,used:0,pending:{},completed:[]};
  if(raw){try{const old=JSON.parse(raw);if(old&&old.date===date){state={date,used:Math.max(0,Math.min(10,Math.floor(Number(old.used)||0))),pending:old.pending&&typeof old.pending==="object"?old.pending:{},completed:Array.isArray(old.completed)?old.completed.slice(-30):[]};}}catch(_){}}
  // Netlify may terminate a function before its catch/finally path can release a
  // reservation. Expire abandoned in-flight reservations after ninety seconds.
  const now=Date.now();Object.keys(state.pending).forEach(id=>{if(!Number.isFinite(Number(state.pending[id]))||now-Number(state.pending[id])>90000)delete state.pending[id];});
  return state;
}
function geminiMcqQuotaResult_(state){const pending=Object.keys(state.pending||{}).length;return {ok:true,date:state.date,limit:10,used:state.used,remaining:Math.max(0,10-state.used-pending),pending};}
function getGeminiMcqQuota_(user){
  const date=geminiMcqQuotaDate_(),key=geminiMcqQuotaKey_(user),lock=LockService.getScriptLock();lock.waitLock(10000);
  try{const props=PropertiesService.getScriptProperties(),state=readGeminiMcqQuotaState_(props,key,date);props.setProperty(key,JSON.stringify(state));return geminiMcqQuotaResult_(state);}finally{lock.releaseLock();}
}
function reserveGeminiMcqQuota_(user){
  const date=geminiMcqQuotaDate_(),key=geminiMcqQuotaKey_(user),lock=LockService.getScriptLock();lock.waitLock(10000);
  try{const props=PropertiesService.getScriptProperties(),state=readGeminiMcqQuotaState_(props,key,date);if(state.used+Object.keys(state.pending).length>=10)throw new Error("Daily Gemini MCQ limit reached (10/10). Your allowance resets at midnight India time.");const id=Utilities.getUuid();state.pending[id]=new Date().getTime();props.setProperty(key,JSON.stringify(state));return {...geminiMcqQuotaResult_(state),reservationId:id};}finally{lock.releaseLock();}
}
function commitGeminiMcqQuota_(user,reservationId,date){
  const key=geminiMcqQuotaKey_(user),lock=LockService.getScriptLock();lock.waitLock(10000);
  try{const props=PropertiesService.getScriptProperties(),currentDate=geminiMcqQuotaDate_(),state=readGeminiMcqQuotaState_(props,key,currentDate),id=String(reservationId||"");if(state.completed.includes(id))return geminiMcqQuotaResult_(state);if(String(date)!==currentDate||!Object.prototype.hasOwnProperty.call(state.pending,id))throw new Error("The Gemini quota reservation expired. Please refresh your allowance and try again.");delete state.pending[id];state.used=Math.min(10,state.used+1);state.completed.push(id);state.completed=state.completed.slice(-30);props.setProperty(key,JSON.stringify(state));return geminiMcqQuotaResult_(state);}finally{lock.releaseLock();}
}
function releaseGeminiMcqQuota_(user,reservationId,date){
  const key=geminiMcqQuotaKey_(user),lock=LockService.getScriptLock();lock.waitLock(10000);
  try{const props=PropertiesService.getScriptProperties(),currentDate=geminiMcqQuotaDate_(),state=readGeminiMcqQuotaState_(props,key,currentDate),id=String(reservationId||"");if(String(date)===currentDate&&Object.prototype.hasOwnProperty.call(state.pending,id))delete state.pending[id];props.setProperty(key,JSON.stringify(state));return geminiMcqQuotaResult_(state);}finally{lock.releaseLock();}
}


function auditCsePrelimsStoredContent_(user) {
  requireAdmin_(user);
  const ss=getDatabase();
  const report={ok:true,standard:"UPSC CSE Prelims 2027",generatedAt:new Date().toISOString(),gs:{total:0,withGsSyllabusSignals:0,withoutGsSyllabusSignals:0,pibTagged:0,nonPibCurrentAffairsTagged:0},csat:{total:0,valid:0,needsReview:0},notes:[]};
  const gs=ss.getSheetByName(GEMINI_MCQ_POOL_SHEET_);
  if(gs&&gs.getLastRow()>1){
    const rows=gs.getRange(2,1,gs.getLastRow()-1,4).getValues();
    const signals=/history|geograph|polity|constitution|parliament|governance|econom|bank|inflation|environment|ecolog|biodivers|climate|science|technology|space|international|current affair|freedom|monsoon|ecosystem/i;
    rows.forEach((r)=>{report.gs.total++;let q={};try{q=JSON.parse(String(r[2]||"{}"));}catch(_){}
      const body=[q.stem,q.concept,q.conceptTag,q.explanation].join(" ");
      if(signals.test(body))report.gs.withGsSyllabusSignals++;else report.gs.withoutGsSyllabusSignals++;
      if(/^https:\/\/(?:www\.)?pib\.gov\.in\//i.test(String(q.sourceUrl||"")))report.gs.pibTagged++;
      else if(/current affair|current events/i.test(body))report.gs.nonPibCurrentAffairsTagged++;
    });
  }
  const cs=ss.getSheetByName(GEMINI_CSAT_POOL_SHEET_);
  if(cs&&cs.getLastRow()>1){
    const rows=cs.getRange(2,1,cs.getLastRow()-1,4).getValues();
    rows.forEach((r)=>{report.csat.total++;let c={};try{c=JSON.parse(String(r[2]||"{}"));}catch(_){}
      const nestedPassageCount=Array.isArray(c.passages)?c.passages.reduce((n,p)=>n+(Array.isArray(p&&p.questions)?p.questions.length:0),0):0;
      const inferredMini=String(c.bankMode||"")==="mini"||c.miniMode===true||(nestedPassageCount===2&&(Array.isArray(c.questions)&&c.questions.length===2||Array.isArray(c.questions)&&c.questions.length===4));
      if(geminiCsatChallengeIsValid_(c,inferredMini))report.csat.valid++;else report.csat.needsReview++;
    });
  }
  if(report.gs.withoutGsSyllabusSignals)report.notes.push("Some stored GS questions lack obvious GS syllabus keywords; manually review before reuse.");
  if(report.gs.nonPibCurrentAffairsTagged)report.notes.push("Some stored current-affairs GS questions lack a PIB source URL; verify provenance before reuse.");
  if(report.csat.needsReview)report.notes.push("Some stored CSAT challenges fail the current structure/content validator; regenerate or review them.");
  report.notes.push("This is a conservative automated screening report, not a human fact-check. No stored rows were changed.");
  return report;
}



/* AUTHENTIC PYQ REPOSITORY + DETERMINISTIC MOCK ENGINE (v232)
 * Drive is read-only. Import runs only after an administrator explicitly
 * invokes syncPyqDriveRepository. Supported source files are JSON exports with
 * {"questions":[{id,paper,year,subject,topic,question,options,answer,explanation?,source?}]}.
 * No AI calls are made by these functions. Existing EncryptedRecords are untouched.
 */
const PYQ_DRIVE_FOLDER_ID_ = "16gly0KZXDEk67xD9kJLjOxOXx3Ch8vKu";
const PYQ_REPOSITORY_SHEET_ = "PYQRepositoryV1";
const PYQ_MOCKS_SHEET_ = "PYQMockAttemptsV1";
const PYQ_REPO_HEADERS_ = ["QuestionId","Paper","Year","Subject","Topic","QuestionJSON","SourceFileId","SourceFileName","ImportedAt","Active"];
const PYQ_MOCK_HEADERS_ = ["AttemptId","OwnerId","Paper","StartedAt","SubmittedAt","QuestionIdsJSON","AnswersJSON","ResultJSON","QuestionsSnapshotJSON"];
function pyqEnsureSheet_(name, headers) {
  const ss=getDatabase(); let sh=ss.getSheetByName(name);
  if(!sh){sh=ss.insertSheet(name);sh.appendRow(headers);}
  if(sh.getLastRow()===0)sh.appendRow(headers);
  if(name===PYQ_MOCKS_SHEET_ && sh.getLastColumn()<headers.length) sh.getRange(1,headers.length).setValue(headers[headers.length-1]);
  return sh;
}
function pyqText_(v,max){const s=String(v==null?"":v).trim();if(!s||s.length>max)throw new Error("Invalid PYQ field.");return s;}
function pyqValidateQuestion_(q){
  if(!q||typeof q!=="object")throw new Error("Invalid question object.");
  const id=pyqText_(q.id,120),paper=String(q.paper||"GS").toUpperCase();
  if(!["GS","CSAT"].includes(paper))throw new Error("Paper must be GS or CSAT.");
  const year=Number(q.year);if(!Number.isInteger(year)||year<1995||year>2027)throw new Error("Invalid PYQ year.");
  const question=pyqText_(q.question,12000),subject=pyqText_(q.subject||"Unclassified",120),topic=pyqText_(q.topic||"Unclassified",180);
  if(!Array.isArray(q.options)||q.options.length!==4||q.options.some(x=>typeof x!=="string"||!x.trim()||x.length>2000))throw new Error("Each PYQ must have exactly four text options.");
  const answer=String(q.answer||"").toUpperCase();if(!["A","B","C","D"].includes(answer))throw new Error("Answer must be A, B, C or D.");
  return {id,paper,year,subject,topic,question,options:q.options.map(x=>String(x).trim()),answer,explanation:String(q.explanation||"").slice(0,5000),source:String(q.source||"").slice(0,500),
    originalQuestionNumber:String(q.originalQuestionNumber||""),paperSet:String(q.paperSet||""),pageNumber:Number(q.pageNumber)||0,section:String(q.section||""),subtopic:String(q.subtopic||""),difficulty:String(q.difficulty||"Medium"),cognitiveLevel:String(q.cognitiveLevel||"Understanding"),questionType:String(q.questionType||"MCQ"),examTips:String(q.examTips||""),keywords:Array.isArray(q.keywords)?q.keywords:[],answerConfidence:String(q.answerConfidence||"High"),verificationStatus:String(q.verificationStatus||"Verified"),examName:String(q.examName||""),sourcePdf:String(q.sourcePdf||""),totalPagesExamined:Number(q.totalPagesExamined)||0};
}
function syncPyqDriveRepository_(user,args){
  requireAdmin_(user); const requested=String(args[0]&&args[0].folderId||PYQ_DRIVE_FOLDER_ID_);
  if(requested!==PYQ_DRIVE_FOLDER_ID_)throw new Error("Only the configured PYQ source folder is permitted.");
  const lock=LockService.getScriptLock();
  if(!lock.tryLock(30000))throw new Error("Another PYQ import or submission is running. Please retry shortly.");
  try{
    const folder=DriveApp.getFolderById(PYQ_DRIVE_FOLDER_ID_);
    const sh=pyqEnsureSheet_(PYQ_REPOSITORY_SHEET_,PYQ_REPO_HEADERS_);
    const existing=sh.getLastRow()>1?sh.getRange(2,1,sh.getLastRow()-1,10).getValues():[];
    const seen=new Set(existing.map(r=>String(r[0])));
    let scanned=0,added=0,skipped=0,errors=[],pending=[];
    const files=folder.getFiles();
    while(files.hasNext()){
      const f=files.next();scanned++;
      if(f.getMimeType()!==MimeType.PLAIN_TEXT&&f.getName().toLowerCase().slice(-5)!==".json"){skipped++;continue;}
      try{
        const parsed=JSON.parse(f.getBlob().getDataAsString("UTF-8"));
        const list=Array.isArray(parsed)?parsed:parsed.questions;
        if(!Array.isArray(list))throw new Error("Expected a questions array.");
        const fileRows=[],fileIds=new Set();
        list.forEach(raw=>{
          const q=pyqValidateQuestion_(raw);
          if(seen.has(q.id)||fileIds.has(q.id)){skipped++;return;}
          fileIds.add(q.id);
          fileRows.push([q.id,q.paper,q.year,q.subject,q.topic,JSON.stringify(q),f.getId(),f.getName(),new Date().toISOString(),true]);
        });
        // A source file is committed only after every question in it validates.
        pending=pending.concat(fileRows);fileIds.forEach(id=>seen.add(id));added+=fileRows.length;
      }catch(e){errors.push({file:f.getName(),error:String(e.message||e).slice(0,180)});}
    }
    if(pending.length){
      const first=sh.getLastRow()+1;
      sh.getRange(first,1,pending.length,PYQ_REPO_HEADERS_.length).setValues(pending);
    }
    return {ok:true,readOnly:true,folderId:PYQ_DRIVE_FOLDER_ID_,scanned,added,skipped,errors:errors.slice(0,30),repositoryCount:Math.max(0,sh.getLastRow()-1)};
  }finally{lock.releaseLock();}
}

function pyqJsonNormaliseQuestion_(raw,meta,index){
  if(!raw||typeof raw!=="object")throw new Error("Question "+(index+1)+" must be an object.");
  const question=String(raw.question_text||"").trim();
  const year=Number(raw.year);
  if(!Number.isInteger(year)||year<1995||year>2027)throw new Error("Question "+(index+1)+": year must be between 1995 and 2027.");
  const examSubject=String(raw.subject||meta.subject||"").trim();
  const section=String(raw.section||"").trim();
  const explicitPaper=String(raw.paper||raw.paper_type||meta.paper||meta.paper_type||"").trim().toUpperCase();
  const classificationText=[examSubject,section,String(raw.topic||""),String(raw.subtopic||""),String(meta.exam_name||"")].join(" ");
  const csatSignals=/\\bCSAT\\b|PAPER\\s*(?:II|2)|PAPER[- ]?2|APTITUDE|COMPREHENSION|READING\\s+COMPREHENSION|LOGICAL\\s+REASONING|ANALYTICAL\\s+REASONING|DECISION\\s+MAKING|INTERPERSONAL\\s+SKILLS|BASIC\\s+NUMERACY|DATA\\s+INTERPRETATION|QUANTITATIVE\\s+APTITUDE/i.test(classificationText);
  let paper;
  if(explicitPaper==="GS"||explicitPaper==="CSAT")paper=explicitPaper;
  else if(csatSignals)paper="CSAT";
  else if(/GENERAL\\s+STUDIES|PAPER\\s*I|GS\\s*PAPER/i.test(classificationText))paper="GS";
  else throw new Error("Question "+(index+1)+": cannot confidently classify GS vs CSAT. Set question.paper or exam_metadata.paper to GS or CSAT.");
  if(String(raw.question_type||"MCQ").toUpperCase()!=="MCQ")throw new Error("Question "+(index+1)+": only MCQ questions can be added to the current PYQ mock repository.");
  const opts=Array.isArray(raw.options)?raw.options:[];
  if(opts.length!==4)throw new Error("Question "+(index+1)+": exactly four options are required.");
  const optionIds=opts.map((o,i)=>String(o&&o.option_id||"").trim().toUpperCase());
  if(optionIds.join(",")!=="A,B,C,D")throw new Error("Question "+(index+1)+": option IDs must be A, B, C and D in order.");
  const options=opts.map(o=>String(o&&o.option_text||"").trim());
  if(options.some(x=>!x||x.length>2000)||new Set(options.map(x=>x.toLowerCase())).size!==4)throw new Error("Question "+(index+1)+": option text must be non-empty and unique.");
  const answer=String(raw.correct_answer&&raw.correct_answer.option_id||"").trim().toUpperCase();
  if(!/^[ABCD]$/.test(answer))throw new Error("Question "+(index+1)+": correct_answer.option_id must be A, B, C or D.");
  const answerText=String(raw.correct_answer&&raw.correct_answer.answer_text||"").trim();
  if(answerText&&answerText.toLowerCase()!==options["ABCD".indexOf(answer)].toLowerCase())throw new Error("Question "+(index+1)+": answer_text does not match the selected option.");
  if(String(raw.verification_status||"").toLowerCase()!=="verified")throw new Error("Question "+(index+1)+": verification_status must be Verified before importing it as an authentic PYQ.");
  if(!question||question.length>12000)throw new Error("Question "+(index+1)+": question_text is required and must be under 12,000 characters.");
  const sol=raw.solution&&typeof raw.solution==="object"?raw.solution:{};
  const step=Array.isArray(sol.step_by_step_explanation)?sol.step_by_step_explanation.map(x=>String(x||"").trim()).filter(Boolean):[];
  const analysis=sol.option_analysis&&typeof sol.option_analysis==="object"?sol.option_analysis:{};
  const explanation=[
    sol.concept?"Concept: "+sol.concept:"",
    Array.isArray(sol.given_information)&&sol.given_information.length?"Given information: "+sol.given_information.join("; "):"",
    sol.formula_used?"Formula: "+sol.formula_used:"",
    step.length?"Step-by-step:\\n"+step.map((x,i)=>(i+1)+". "+x).join("\\n"):"",
    ["A","B","C","D"].map(k=>analysis[k]?k+": "+analysis[k]:"").filter(Boolean).join("\\n"),
    sol.final_answer?"Final answer: "+sol.final_answer:""
  ].filter(Boolean).join("\\n\\n");
  if(!explanation.trim())throw new Error("Question "+(index+1)+": solution explanation is required.");
  const rawId=String(raw.question_id||"").trim()||("Q"+String(index+1).padStart(4,"0"));
  const examKey=String(meta.exam_name||"UPSC").toUpperCase().replace(/[^A-Z0-9]+/g,"_").replace(/^_|_$/g,"").slice(0,24)||"UPSC";
  const paperSetKey=String(raw.paper_set==null?"":raw.paper_set).toUpperCase().replace(/[^A-Z0-9]+/g,"_").slice(0,12)||"DEFAULT";
  const fingerprint=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,question,Utilities.Charset.UTF_8).slice(0,6).map(b=>(b+256).toString(16).slice(-2)).join("");
  const id="PYQJSON_"+examKey+"_"+year+"_"+paper+"_"+paperSetKey+"_"+rawId.replace(/[^A-Z0-9_-]/gi,"_").slice(0,28)+"_"+fingerprint;
  const topic=String(raw.topic||raw.subtopic||"Unclassified").trim();
  const sourceName=String(meta.source_pdf||"Manual JSON PYQ import").trim();
  return {
    id:"PYQJSON_"+id,paper,year,subject:examSubject||"Unclassified",topic,
    question,options,answer,explanation:explanation.slice(0,5000),
    source:"Verified PYQ JSON · "+String(meta.exam_name||"UPSC")+ " · "+sourceName,
    originalQuestionNumber:String(raw.original_question_number||""),
    paperSet:raw.paper_set==null?"":String(raw.paper_set),
    pageNumber:Number(raw.page_number)||0,section,subtopic:String(raw.subtopic||""),
    difficulty:String(raw.difficulty||"Medium"),cognitiveLevel:String(raw.cognitive_level||"Understanding"),
    questionType:"MCQ",examTips:String(raw.exam_tips||""),
    keywords:Array.isArray(raw.keywords)?raw.keywords.map(String):[],
    answerConfidence:String(raw.answer_confidence||"High"),
    verificationStatus:"Verified",examName:String(meta.exam_name||""),
    sourcePdf:sourceName,totalPagesExamined:Number(meta.total_pages_examined)||0
  };
}
function importPyqJsonBank_(user,args){
  requireAdmin_(user);
  const payload=args&&args[0]||{},meta=payload.exam_metadata||{},questions=payload.questions;
  if(!Array.isArray(questions)||!questions.length||questions.length>1000)throw new Error("PYQ JSON must contain 1–1,000 questions.");
  const normal=questions.map((q,i)=>pyqJsonNormaliseQuestion_(q,meta,i));
  const ids=new Set(),stems=new Set();
  normal.forEach((q,i)=>{
    if(ids.has(q.id))throw new Error("Duplicate question_id at item "+(i+1)+".");ids.add(q.id);
    const fp=mockQuestionFingerprint_(q.question);if(stems.has(fp))throw new Error("Duplicate question text at item "+(i+1)+".");stems.add(fp);
  });
  const lock=LockService.getScriptLock();if(!lock.tryLock(30000))throw new Error("Another PYQ import or mock operation is running. Retry shortly.");
  try{
    const sh=pyqEnsureSheet_(PYQ_REPOSITORY_SHEET_,PYQ_REPO_HEADERS_);
    const last=sh.getLastRow(),existing=last>1?sh.getRange(2,1,last-1,10).getValues():[];
    const existingIds=new Map(existing.map(r=>[String(r[0]),String(r[5]||"")]));
    const existingStems=new Set();
    existing.forEach(r=>{try{const q=JSON.parse(String(r[5]||"{}"));existingStems.add(mockQuestionFingerprint_(q.question));}catch(_){}});
    const pending=[],skipped=[];
    normal.forEach((q,i)=>{
      const fp=mockQuestionFingerprint_(q.question),serialized=JSON.stringify(q);
      if(existingIds.has(q.id)){
        if(existingIds.get(q.id)!==serialized)throw new Error("Question ID conflict at item "+(i+1)+": "+q.id+" already exists with different content.");
        skipped.push(q.id);return;
      }
      if(existingStems.has(fp)){skipped.push(q.id);return;}
      pending.push([q.id,q.paper,q.year,q.subject,q.topic,serialized,"JSON_IMPORT",String(meta.source_pdf||"Manual JSON import"),new Date().toISOString(),true]);
      existingIds.set(q.id,serialized);existingStems.add(fp);
    });
    if(pending.length){
      const start=sh.getLastRow()+1;
      sh.getRange(start,1,pending.length,PYQ_REPO_HEADERS_.length).setValues(pending);
      SpreadsheetApp.flush();
      const check=sh.getRange(start,1,pending.length,PYQ_REPO_HEADERS_.length).getValues();
      if(check.length!==pending.length||check.some((r,i)=>String(r[0])!==String(pending[i][0])||String(r[5])!==String(pending[i][5]))){
        sh.getRange(start,1,pending.length,PYQ_REPO_HEADERS_.length).clearContent();SpreadsheetApp.flush();
        throw new Error("PYQ import verification failed. No new questions were activated.");
      }
    }
    const gsAdded=pending.filter(r=>r[1]==="GS").length,csatAdded=pending.filter(r=>r[1]==="CSAT").length;
    return {ok:true,scanned:normal.length,added:pending.length,skipped:skipped.length,gsAdded,csatAdded,repositoryCount:Math.max(0,sh.getLastRow()-1),errors:[]};
  }finally{lock.releaseLock();}
}
function getPyqRepositoryStatus_(user){const sh=pyqEnsureSheet_(PYQ_REPOSITORY_SHEET_,PYQ_REPO_HEADERS_);const rows=sh.getLastRow()>1?sh.getRange(2,1,sh.getLastRow()-1,10).getValues():[];return {ok:true,repositoryCount:rows.filter(r=>r[9]===true||String(r[9]).toLowerCase()==="true").length,gsCount:rows.filter(r=>String(r[1])==="GS"&&(r[9]===true||String(r[9]).toLowerCase()==="true")).length,csatCount:rows.filter(r=>String(r[1])==="CSAT"&&(r[9]===true||String(r[9]).toLowerCase()==="true")).length,sourceFolderConfigured:true,driveScanned:false};}
function mockShuffle_(items){const a=items.slice();for(let i=a.length-1;i>0;i--){const n=parseInt(Utilities.getUuid().replace(/-/g," ").replace(/ /g,"").slice(0,8),16)%(i+1);[a[i],a[n]]=[a[n],a[i]];}return a;}
function mockQuestionFingerprint_(value){
  return String(value||"").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
}
function mockNormalizeGeminiQuestion_(raw,paper,index){
  const q=raw&&typeof raw==="object"?raw:{};
  const stem=String(q.stem||q.question||"").trim(),options=Array.isArray(q.options)?q.options.map(x=>String(x).trim()):[];
  const answerIndex=Number.isInteger(q.correctIndex)?q.correctIndex:(Number.isInteger(q.answerIndex)?q.answerIndex:-1);
  if(!stem||stem.length>12000||options.length!==4||options.some(x=>!x||x.length>2000)||new Set(options.map(x=>x.toLowerCase())).size!==4||answerIndex<0||answerIndex>3||!String(q.explanation||"").trim())return null;
  return {id:"GEMINI_"+paper+"_"+String(index),paper,year:null,subject:String(q.subject||q.section||q.upscCategory||"Gemini practice"),topic:String(q.topic||q.section||q.upscCategory||"Gemini practice"),question:stem,options,answer:"ABCD"[answerIndex],explanation:String(q.explanation||""),source:"Gemini shared question bank",sourceType:"GEMINI"};
}
function mockGeminiQuestions_(paper,required){
  let raw=[];
  if(paper==="GS"){
    const sh=geminiMcqPoolSheet_(),last=sh.getLastRow();
    if(last>1){
      const all=sh.getRange(2,1,last-1,4).getValues(),registry=geminiMcqRegistrySheet_(),rl=registry.getLastRow();
      if(rl>1){
        const active=registry.getRange(2,1,rl-1,9).getValues().filter(r=>String(r[7]).toUpperCase()==="ACTIVE").sort((a,b)=>(new Date(b[8]).getTime()||0)-(new Date(a[8]).getTime()||0));
        for(const entry of active){
          const key=String(entry[1]||""),rows=all.filter(r=>String(r[0])===key).sort((a,b)=>Number(a[1])-Number(b[1]));
          if(!key||!geminiMcqRowsAreComplete_(rows))continue;
          const parsed=rows.map(r=>JSON.parse(String(r[2]||"{}")));
          if(parsed.every(q=>mockNormalizeGeminiQuestion_(q,paper,0)!==null)){raw=parsed;break;}
        }
      }
    }
  }else{
    const sh=geminiCsatPoolSheet_(),last=sh.getLastRow();
    if(last>1){
      const rows=sh.getRange(2,1,last-1,4).getValues().filter(r=>{
        try{const c=JSON.parse(String(r[2]||"{}"));return String(c.bankMode||"full")==="full"&&geminiCsatChallengeIsValid_(c,false)&&Array.isArray(c.questions)&&c.questions.length===40;}
        catch(_){return false;}
      }).sort((a,b)=>(new Date(b[3]).getTime()||0)-(new Date(a[3]).getTime()||0));
      for(const row of rows){const c=JSON.parse(String(row[2]));const parsed=c.questions||[];if(parsed.every(q=>mockNormalizeGeminiQuestion_(q,paper,0)!==null)){raw=parsed;break;}}
    }
  }
  const normalized=raw.map((q,i)=>mockNormalizeGeminiQuestion_(q,paper,i)).filter(Boolean),unique=new Set(),out=[];
  for(const q of normalized){const fp=mockQuestionFingerprint_(q.question);if(!fp||unique.has(fp))continue;unique.add(fp);out.push(q);}
  return out.slice(0,required);
}
function createPyqMock_(user,args){
  const req=args[0]||{},paper=String(req.paper||"GS").toUpperCase();
  if(!["GS","CSAT"].includes(paper))throw new Error("Paper must be GS or CSAT.");
  const lock=LockService.getScriptLock();if(!lock.tryLock(30000))throw new Error("The mock service is busy. Please retry.");
  try{
    const total=paper==="GS"?100:80,pyqRequired=paper==="GS"?80:64,geminiRequired=paper==="GS"?20:16,durationMinutes=120;
    const sh=pyqEnsureSheet_(PYQ_REPOSITORY_SHEET_,PYQ_REPO_HEADERS_),last=sh.getLastRow();
    const rows=last>1?sh.getRange(2,1,last-1,10).getValues().filter(r=>String(r[1])===paper&&(r[9]===true||String(r[9]).toLowerCase()==="true")):[];
    if(rows.length<pyqRequired)throw new Error("Insufficient authentic "+paper+" PYQs: "+rows.length+" available; "+pyqRequired+" required for the 80% PYQ allocation.");
    const gemini=mockGeminiQuestions_(paper,geminiRequired);
    if(gemini.length<geminiRequired)throw new Error("Insufficient validated saved Gemini "+paper+" questions: "+gemini.length+" available; "+geminiRequired+" required. No new AI request will be made during a mock.");
    const generated=mockShuffle_(gemini).slice(0,geminiRequired);
    const generatedFingerprints=new Set(generated.map(q=>mockQuestionFingerprint_(q.question)).filter(Boolean));
    const pyqCandidates=mockShuffle_(rows).map(r=>{try{const q=pyqValidateQuestion_(JSON.parse(String(r[5]||"{}")));return {...q,sourceType:"PYQ",source:String(q.source||"Authorised Drive PYQ repository")};}catch(_){return null;}}).filter(Boolean);
    const pyqPool=[],seen=new Set(generatedFingerprints);
    for(const q of pyqCandidates){const fp=mockQuestionFingerprint_(q.question);if(!fp||seen.has(fp))continue;seen.add(fp);pyqPool.push(q);if(pyqPool.length===pyqRequired)break;}
    if(pyqPool.length<pyqRequired)throw new Error("Insufficient unique authentic "+paper+" PYQs after removing duplicates against the Gemini bank: "+pyqPool.length+" unique; "+pyqRequired+" required. No mock was created.");
    const chosen=mockShuffle_(pyqPool.concat(generated));
    if(chosen.length!==total||chosen.filter(q=>q.sourceType==="PYQ").length!==pyqRequired||chosen.filter(q=>q.sourceType==="GEMINI").length!==geminiRequired)throw new Error("Mixed-source mock composition failed integrity validation.");
    const id=Utilities.getUuid(),started=Date.now(),mockSh=pyqEnsureSheet_(PYQ_MOCKS_SHEET_,PYQ_MOCK_HEADERS_);
    const snapshot=chosen.map((q,i)=>({...q,id:String(q.id||"Q_"+i),sourceType:q.sourceType||"PYQ"}));
    mockSh.appendRow([id,String(user.id),paper,"","",JSON.stringify(snapshot.map(q=>q.id)),"","",JSON.stringify(snapshot)]);
    const questions=snapshot.map((q,i)=>({id:q.id,year:q.year||null,subject:q.subject,topic:q.topic,question:q.question,options:q.options,sourceType:q.sourceType,sourceLabel:q.sourceType==="PYQ"?"Authentic PYQ":"Gemini practice",
      originalQuestionNumber:q.originalQuestionNumber||"",paperSet:q.paperSet||"",pageNumber:Number(q.pageNumber)||0,section:q.section||"",subtopic:q.subtopic||"",difficulty:q.difficulty||"",cognitiveLevel:q.cognitiveLevel||"",examTips:q.examTips||"",keywords:Array.isArray(q.keywords)?q.keywords:[],sourcePdf:q.sourcePdf||"",examName:q.examName||""}));
    return {ok:true,attemptId:id,paper,total,startedAt:0,deadlineAt:0,durationMinutes,sourceMix:{PYQ:pyqRequired,GEMINI:geminiRequired},marking:paper==="GS"?{correct:2,incorrect:-2/3,unattempted:0}:{correct:2.5,incorrect:-5/6,unattempted:0},questions};
  }finally{lock.releaseLock();}
}

function startPyqMock_(user,args){
  const req=args[0]||{},id=pyqText_(req.attemptId,80);
  const lock=LockService.getScriptLock();if(!lock.tryLock(30000))throw new Error("The mock service is busy. Please retry.");
  try{
    const sh=pyqEnsureSheet_(PYQ_MOCKS_SHEET_,PYQ_MOCK_HEADERS_),last=sh.getLastRow();
    if(last<2)throw new Error("Mock attempt not found.");
    const rows=sh.getRange(2,1,last-1,9).getValues(),idx=rows.findIndex(r=>String(r[0])===id);
    if(idx<0)throw new Error("Mock attempt not found.");
    const row=rows[idx];
    if(String(row[1])!==String(user.id))throw new Error("This mock belongs to another student.");
    if(String(row[4])||String(row[7])==="SUBMITTED")throw new Error("This mock has already been submitted.");
    if(String(row[3])){
      const existing=Date.parse(row[3]);if(!Number.isFinite(existing))throw new Error("Invalid existing mock start time.");
      return {ok:true,startedAt:existing,deadlineAt:existing+120*60000,durationMinutes:120,resumed:true};
    }
    const now=Date.now();
    sh.getRange(idx+2,4).setValue(new Date(now).toISOString());
    return {ok:true,startedAt:now,deadlineAt:now+120*60000,durationMinutes:120,resumed:false};
  }finally{lock.releaseLock();}
}

function submitPyqMock_(user,args){
  const req=args[0]||{},id=pyqText_(req.attemptId,80),answers=req.answers||{};
  if(!answers||typeof answers!=="object"||Array.isArray(answers))throw new Error("Answers must be an object.");
  const lock=LockService.getScriptLock();if(!lock.tryLock(30000))throw new Error("The mock service is busy. Please retry.");
  try{
    const sh=pyqEnsureSheet_(PYQ_MOCKS_SHEET_,PYQ_MOCK_HEADERS_),last=sh.getLastRow();if(last<2)throw new Error("Mock attempt not found.");
    const rows=sh.getRange(2,1,last-1,9).getValues(),idx=rows.findIndex(r=>String(r[0])===id);if(idx<0)throw new Error("Mock attempt not found.");
    const row=rows[idx];if(String(row[1])!==String(user.id))throw new Error("This mock belongs to another student.");
    if(String(row[4])||String(row[7])==="SUBMITTED"){
      const savedResult=JSON.parse(String(row[7]||"{}"));
      if(!savedResult||typeof savedResult!=="object"||!Number.isFinite(Number(savedResult.score)))throw new Error("This mock was submitted, but its saved result is unavailable. Contact support.");
      return {ok:true,result:savedResult,alreadySubmitted:true};
    }
    const started=Date.parse(row[3]);if(!Number.isFinite(started))throw new Error("Invalid mock start time; contact support.");if(Date.now()>started+120*60000+30000)throw new Error("The examination time has expired. Your answers can no longer be submitted.");
    const snapshot=JSON.parse(String(row[8]||"[]"));if(!Array.isArray(snapshot)||snapshot.length!==(String(row[2])==="GS"?100:80))throw new Error("Mock question snapshot is missing or invalid; scoring was not saved.");
    const expectedPaper=String(row[2]),expectedPyq=expectedPaper==="GS"?80:64,expectedGemini=expectedPaper==="GS"?20:16;
    if(snapshot.filter(q=>q&&q.sourceType==="PYQ").length!==expectedPyq||snapshot.filter(q=>q&&q.sourceType==="GEMINI").length!==expectedGemini)throw new Error("Stored mock source composition is invalid; scoring was not saved.");
    const allowed=new Set(snapshot.map(q=>String(q.id)));Object.keys(answers).forEach(k=>{if(!allowed.has(k))throw new Error("Unexpected question ID in submitted answers.");const v=String(answers[k]).toUpperCase();if(!["A","B","C","D"].includes(v))throw new Error("Invalid answer option.");});
    const paper=String(row[2]),correctMark=paper==="GS"?2:2.5,wrongMark=paper==="GS"?-2/3:-5/6;let correct=0,wrong=0,unattempted=0;const topics={},sourceCounts={PYQ:0,GEMINI:0};
    snapshot.forEach(q=>{const a=String(answers[q.id]||"").toUpperCase(),right=String(q.answer||"").toUpperCase();if(!["A","B","C","D"].includes(right))throw new Error("A stored question has no valid answer key; submission was not saved.");let result="unattempted";if(!a)unattempted++;else if(a===right){correct++;result="correct";}else{wrong++;result="wrong";}const t=q.topic||"Unclassified";topics[t]=topics[t]||{correct:0,wrong:0,unattempted:0};topics[t][result]++;const source=q.sourceType==="GEMINI"?"GEMINI":"PYQ";sourceCounts[source]++;});
    const score=correct*correctMark+wrong*wrongMark,result={total:snapshot.length,correct,wrong,unattempted,score:Number(score.toFixed(2)),maxMarks:snapshot.length*correctMark,accuracy:correct+wrong?Number((correct/(correct+wrong)*100).toFixed(1)):0,topicBreakdown:topics,sourceCounts};
    sh.getRange(idx+2,5,1,4).setValues([[new Date().toISOString(),JSON.stringify(answers),JSON.stringify(result),"SUBMITTED"]]);return {ok:true,result};
  }finally{lock.releaseLock();}
}
function getPyqMockHistory_(user){const sh=pyqEnsureSheet_(PYQ_MOCKS_SHEET_,PYQ_MOCK_HEADERS_),last=sh.getLastRow();const rows=last>1?sh.getRange(2,1,last-1,8).getValues():[];return {ok:true,attempts:rows.filter(r=>String(r[1])===String(user.id)&&String(r[7])==="SUBMITTED").map(r=>({attemptId:r[0],paper:r[2],startedAt:r[3],submittedAt:r[4],result:JSON.parse(r[6]||"{}") }))};}


function getAdminOperationsOverview_(user){
  requireAdmin_(user);
  const ss=getDatabase();
  const sheetSummary={};
  [RECORDS_SHEET,META_SHEET,SENT_SHEET,PASSKEY_SHEET,PYQ_REPOSITORY_SHEET_,PYQ_MOCKS_SHEET_].forEach(name=>{
    const sh=ss.getSheetByName(name);
    sheetSummary[name]={exists:!!sh,lastRow:sh?sh.getLastRow():0,dataRows:sh?Math.max(0,sh.getLastRow()-1):0};
  });
  const pyq=getPyqRepositoryStatus_(user);
  const mockSheet=ss.getSheetByName(PYQ_MOCKS_SHEET_);
  let submitted=0,active=0;
  if(mockSheet&&mockSheet.getLastRow()>1){
    const rows=mockSheet.getRange(2,1,mockSheet.getLastRow()-1,8).getValues();
    rows.forEach(r=>{if(String(r[4]||"").trim())submitted++;else active++;});
  }
  return {ok:true,generatedAt:new Date().toISOString(),timezone:Session.getScriptTimeZone(),
    sheets:sheetSummary,pyq:{repositoryCount:pyq.repositoryCount,gsCount:pyq.gsCount,csatCount:pyq.csatCount,driveScanned:false},
    mocks:{submitted,active},drive:{folderConfigured:!!PYQ_DRIVE_FOLDER_ID_,scanned:false,mode:"read-only-on-explicit-admin-import"}};
}


// Admin-imported Current Affairs bank used as the GS source on CSAT planner days.
const CA_QBANK_SHEET_ = "CURRENT_AFFAIRS_QBANK";
const CA_DAILY_SHEET_ = "CURRENT_AFFAIRS_DAILY";
const CA_CLAIMS_SHEET_ = "CURRENT_AFFAIRS_CLAIMS";
function caQbankSheet_(){const ss=getDatabase();let sh=ss.getSheetByName(CA_QBANK_SHEET_);if(!sh){sh=ss.insertSheet(CA_QBANK_SHEET_);sh.appendRow(["BankId","QuestionIndex","QuestionJson","ImportedAt","Title"]);sh.setFrozenRows(1);}return sh;}
function caDailySheet_(){const ss=getDatabase();let sh=ss.getSheetByName(CA_DAILY_SHEET_);if(!sh){sh=ss.insertSheet(CA_DAILY_SHEET_);sh.appendRow(["PlanDate","QuestionIndex","QuestionJson","BankId","CreatedAt"]);sh.setFrozenRows(1);}return sh;}
function caClaimsSheet_(){const ss=getDatabase();let sh=ss.getSheetByName(CA_CLAIMS_SHEET_);if(!sh){sh=ss.insertSheet(CA_CLAIMS_SHEET_);sh.appendRow(["UserId","PlanDate","IndexesJson","CreatedAt","RequestId","SetNumber"]);sh.setFrozenRows(1);}return sh;}
function caNormaliseStoredQuestion_(q,i){
  const stem=String(q.question||q.stem||q.prompt||"").trim(),opts=Array.isArray(q.options)?q.options:[];
  const options=opts.map(x=>String(typeof x==="string"?x:(x&&typeof x==="object"?(x.text||x.label||""):"")).trim());
  let answer=String(q.correct_answer||q.answer||q.correctOption||"").trim().toUpperCase();
  if(Number.isInteger(q.correctIndex)&&q.correctIndex>=0&&q.correctIndex<4)answer="ABCD"[q.correctIndex];
  if(!/^[ABCD]$/.test(answer)){const ix=options.findIndex(x=>x===String(q.correct_option_text||""));if(ix>=0)answer="ABCD"[ix];}
  if(!stem||stem.length>6000||options.length!==4||options.some(x=>!x||x.length>1600)||new Set(options.map(x=>x.toLowerCase())).size!==4||!/^[ABCD]$/.test(answer)||!String(q.explanation||q.solution||"").trim())throw new Error("Invalid Current Affairs question at index "+(i+1)+".");
  const source=q.source&&typeof q.source==="object"?q.source:{};
  return {stem,options,correctIndex:"ABCD".indexOf(answer),explanation:String(q.explanation||q.solution).slice(0,8000),difficulty:"UPSC-level",upscCategory:"Not applicable",subject:String(q.subject||"Current Affairs").slice(0,120),gsPaper:String(q.gs_paper||q.paper||"").slice(0,40),year:Number(q.year)||0,sourceMonth:String(q.month||""),sourceFileName:String(source.file_name||source.fileName||"").slice(0,200),sourcePage:String(source.page_reference||source.pages||"").slice(0,100)};
}
function publishCurrentAffairsQuestionBank_(user,args){
  requireAdmin_(user);const data=args&&args[0]||{},questions=data.questions;
  if(!Array.isArray(questions)||questions.length<40||questions.length>1000)throw new Error("Upload a Current Affairs bank containing 40–1,000 valid questions. The active bank will not be changed.");
  const title=String(data.title||"Current Affairs question bank").slice(0,120),bankId=String(data.bankId||Utilities.getUuid()).slice(0,100);
  const normal=questions.map(caNormaliseStoredQuestion_);
  const seen=new Set();normal.forEach((q,i)=>{const fp=q.stem.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();if(seen.has(fp))throw new Error("Duplicate question stem at item "+(i+1)+".");seen.add(fp);});
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  try{
    const sh=caQbankSheet_();
    // Stage a new immutable bank under a fresh ID. Never clear the currently
    // active bank before the replacement has been completely written/read back.
    const rows=normal.map((q,i)=>[bankId,i,JSON.stringify(q),new Date(),title]);
    const startRow=Math.max(2,sh.getLastRow()+1);
    sh.getRange(startRow,1,rows.length,5).setValues(rows);
    SpreadsheetApp.flush();
    const written=sh.getRange(startRow,1,rows.length,5).getValues();
    if(written.length!==rows.length||written.some((r,i)=>String(r[0])!==bankId||Number(r[1])!==i||!String(r[2]||""))) {
      sh.getRange(startRow,1,rows.length,5).clearContent();
      SpreadsheetApp.flush();
      throw new Error("Question bank verification failed. The previous active bank remains unchanged.");
    }
    // Atomic pointer switch: the active ID changes only after successful write/read-back.
    PropertiesService.getScriptProperties().setProperty("CA_ACTIVE_QBANK",bankId);
    SpreadsheetApp.flush();
  } finally{lock.releaseLock();}
  return {ok:true,bankId,title,count:normal.length,ready:true,publicationStatus:"active"};
}
function deleteCurrentAffairsQuestionBank_(user,args){
  requireAdmin_(user);const requested=String((args&&args[0]&&args[0].bankId)||"");const lock=LockService.getScriptLock();lock.waitLock(10000);
  try{const active=String(PropertiesService.getScriptProperties().getProperty("CA_ACTIVE_QBANK")||"");if(requested&&requested!==active)return {ok:true,deleted:true,activeBankPreserved:true};const sh=caQbankSheet_(),last=sh.getLastRow();if(last>1)sh.getRange(2,1,last-1,5).clearContent();PropertiesService.getScriptProperties().deleteProperty("CA_ACTIVE_QBANK");SpreadsheetApp.flush();return {ok:true,deleted:true};}
  finally{lock.releaseLock();}
}
function getCurrentAffairsQuestionBankStatus_(args){
  const bankId=String(PropertiesService.getScriptProperties().getProperty("CA_ACTIVE_QBANK")||"");
  const sh=caQbankSheet_(),last=sh.getLastRow();if(!bankId||last<2)return {ok:true,ready:false,count:0,bankId:""};
  const rows=sh.getRange(2,1,last-1,5).getValues().filter(r=>String(r[0])===bankId);
  return {ok:true,ready:rows.length>=40,count:rows.length,bankId,title:String(rows[0]&&rows[0][4]||"")};
}
function prepareCurrentAffairsDailyBank_(args){
  const caller=args&&args[0]||{};if(String(caller.schedulerToken||"")!=="CA_DAILY_SCHEDULER_INTERNAL")throw new Error("Scheduler authorization required.");
  const date=String(caller.date||"");if(!isRealIsoDate_(date))throw new Error("Valid plan date required.");
  const status=getCurrentAffairsQuestionBankStatus_([]);if(!status.ready)throw new Error("Current Affairs JSON bank must contain at least 40 valid questions. No Gemini fallback is permitted.");
  const source=caQbankSheet_(),sourceLast=source.getLastRow(),sourceRows=sourceLast>1?source.getRange(2,1,sourceLast-1,5).getValues().filter(r=>String(r[0])===status.bankId):[];
  const daily=caDailySheet_(),last=daily.getLastRow(),existing=last>1?daily.getRange(2,1,last-1,5).getValues().filter(r=>String(r[0])===date).sort((a,b)=>Number(a[1])-Number(b[1])):[];
  const seen=new Set(existing.map(r=>{try{return JSON.parse(String(r[2]||"{}")).stem||JSON.parse(String(r[2]||"{}")).question||"";}catch(_){return "";}}).filter(Boolean).map(x=>String(x).normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim()));
  const additions=sourceRows.filter(r=>{try{const q=JSON.parse(String(r[2]||"{}")),fp=String(q.stem||q.question||"").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();if(!fp||seen.has(fp))return false;seen.add(fp);return true;}catch(_){return false;}});
  if(additions.length){const startIndex=existing.length,write=additions.map((r,i)=>[date,startIndex+i,r[2],status.bankId,new Date()]);daily.getRange(daily.getLastRow()+1,1,write.length,5).setValues(write);SpreadsheetApp.flush();}
  return {ok:true,ready:existing.length+additions.length>=40,count:existing.length+additions.length,bankId:status.bankId};
}
function readDailyCurrentAffairsBatch_(user,args){
  if(!user||!/^[0-9]+$/.test(String(user.id||"")))throw new Error("Verified student identity required.");
  const ctx=args&&args[0]||{},date=String(ctx.date||""),requestId=String(ctx.requestId||"").trim();
  // Delivery sizes are whole questions only. Floor before clamping so a malformed
  // decimal from a stale client can never make Array.slice return a short set.
  const rawCount=Number(ctx.count),count=Math.max(1,Math.min(15,Number.isFinite(rawCount)&&rawCount>0?Math.floor(rawCount):10));
  if(!isRealIsoDate_(date))throw new Error("Valid planner date required.");
  if(!requestId||requestId.length>120)throw new Error("A stable requestId is required so retries cannot consume another question set.");
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  try{
    const daily=caDailySheet_();let last=daily.getLastRow(),rows=last>1?daily.getRange(2,1,last-1,5).getValues().filter(r=>String(r[0])===date).sort((a,b)=>Number(a[1])-Number(b[1])):[];
    const status=getCurrentAffairsQuestionBankStatus_([]);
    if(!status.ready)return {ok:true,ready:false,bankCount:0,reason:"current_affairs_bank_not_ready",message:"Import and publish a Current Affairs JSON bank containing at least 40 valid questions. No Gemini fallback is permitted."};
    const source=caQbankSheet_(),sourceLast=source.getLastRow(),sourceRows=sourceLast>1?source.getRange(2,1,sourceLast-1,5).getValues().filter(r=>String(r[0])===status.bankId):[];
    if(sourceRows.length<40)return {ok:true,ready:false,bankCount:sourceRows.length,reason:"current_affairs_bank_not_ready",message:"The active Current Affairs JSON bank contains fewer than 40 stored questions."};
    // Keep every previously allocated index stable, then append distinct questions
    // from the active administrator-imported bank. This expands old 40-question
    // date pools without invalidating historical claims or repeating questions.
    const fingerprint=value=>String(value||"").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
    const seen=new Set(rows.map(r=>{try{const q=JSON.parse(String(r[2]||"{}"));return fingerprint(q.stem||q.question);}catch(_){return "";}}).filter(Boolean));
    const additions=sourceRows.filter(r=>{try{const q=JSON.parse(String(r[2]||"{}")),fp=fingerprint(q.stem||q.question);if(!fp||seen.has(fp))return false;seen.add(fp);return true;}catch(_){return false;}});
    if(additions.length){const write=additions.map((r,i)=>[date,rows.length+i,r[2],status.bankId,new Date()]);daily.getRange(daily.getLastRow()+1,1,write.length,5).setValues(write);SpreadsheetApp.flush();rows=rows.concat(write);}
    rows=rows.filter(r=>String(r[0])===date).sort((a,b)=>Number(a[1])-Number(b[1]));
    if(rows.length<40||new Set(rows.map(r=>Number(r[1]))).size!==rows.length)return {ok:true,ready:false,bankCount:rows.length,reason:"current_affairs_bank_not_ready",message:"The imported Current Affairs bank could not be expanded into a complete unique date pool."};
    const claims=caClaimsSheet_(),cl=claims.getLastRow(),all=cl>1?claims.getRange(2,1,cl-1,6).getValues().filter(r=>String(r[1])===date&&String(r[0])===String(user.id)):[];
    const prior=all.find(r=>String(r[4])===requestId);
    const normaliseClaimIndexes=value=>{
      let parsed=value;
      if(typeof parsed==="string"){try{parsed=JSON.parse(parsed);}catch(e){return [];}}
      if(!Array.isArray(parsed))return [];
      return parsed.map(x=>typeof x==="number"?x:(/^\d+$/.test(String(x))?Number(x):NaN)).filter(x=>Number.isInteger(x)&&x>=0&&x<rows.length);
    };
    let indexes,setNumber;
    const used=new Set(all.flatMap(r=>normaliseClaimIndexes(r[2])));
    if(prior){
      indexes=normaliseClaimIndexes(prior[2]);
      setNumber=Number(prior[5])||all.indexOf(prior)+1;
      if(indexes.length!==count||new Set(indexes).size!==indexes.length)return {ok:true,ready:false,completed:used.size,remaining:Math.max(0,rows.length-used.size),total:rows.length,reason:"existing_claim_mismatch",message:"This saved request has a different or incomplete Current Affairs claim. Refresh the page and retry; no new questions were consumed."};
    }else{
      const available=rows.map((r,i)=>i).filter(i=>!used.has(i));
      if(available.length<count)return {ok:true,ready:false,completed:used.size,remaining:available.length,total:rows.length,reason:"daily_question_limit_reached",message:`Only ${available.length} unused Current Affairs question(s) remain for this date; ${count} are required. No repeated questions were served.`};
      setNumber=all.length+1;
      indexes=available.slice(0,count);
      // This should be guaranteed by the available-count check. Keep a structured
      // recovery response instead of throwing a generic HTTP 400 if stored data is
      // inconsistent or a future code change violates the invariant.
      if(indexes.length!==count)return {ok:true,ready:false,completed:used.size,remaining:available.length,total:rows.length,reason:"claim_allocation_mismatch",message:"The Current Affairs claim could not be allocated safely. No new claim was saved; contact the administrator with the request ID."};
      claims.appendRow([String(user.id),date,JSON.stringify(indexes),new Date(),requestId,setNumber]);
      SpreadsheetApp.flush();
    }
    if(!Array.isArray(indexes)||indexes.length!==count||indexes.some(i=>!Number.isInteger(i)||i<0||i>=rows.length))return {ok:true,ready:false,completed:used.size,remaining:Math.max(0,rows.length-used.size),total:rows.length,reason:"invalid_claim_indexes",message:"A stored Current Affairs claim is invalid. No repeated questions were served; contact the administrator."};
    const questions=indexes.map(i=>{const q=JSON.parse(String(rows[i][2]));return {...q,source:"ADMIN_CURRENT_AFFAIRS_JSON"};});
    const completed=prior?used.size:Math.min(rows.length,used.size+indexes.length);
    return {ok:true,ready:true,questions,bankCount:rows.length,completed,remaining:Math.max(0,rows.length-completed),total:rows.length,setNumber,bankId:"ca_"+date};
  }finally{lock.releaseLock();}
}

function handleAction(data) {
  const action=String(data.action||""),args=Array.isArray(data.args)?data.args:[];
  if(action==="health")return {ok:true,service:APP_TITLE,authenticated:true,postRequired:true};
  if(action==="getAdminOperationsOverview")return getAdminOperationsOverview_(getUser(data));
  if(action==="getSchedule")return {ok:true,schedule:getSchedule(getMeta("TELEGRAM_SCHEDULE"))};
  if(action==="getTelegramDailyPlan")return getTelegramDailyPlan_(args);
  if(action==="auditCsePrelimsStoredContent")return auditCsePrelimsStoredContent_(getUser(data));
  if(action==="getPyqRepositoryStatus")return getPyqRepositoryStatus_(getUser(data));
  if(action==="syncPyqDriveRepository")return syncPyqDriveRepository_(getUser(data),args);
  if(action==="importPyqJsonBank")return importPyqJsonBank_(getUser(data),args);
  if(action==="createPyqMock")return createPyqMock_(getUser(data),args);
  if(action==="startPyqMock")return startPyqMock_(getUser(data),args);
  if(action==="submitPyqMock")return submitPyqMock_(getUser(data),args);
  if(action==="getPyqMockHistory")return getPyqMockHistory_(getUser(data));
  if(action==="getNextTelegramDailyPlan")return getNextTelegramDailyPlan_(args);
  if(action==="getTelegramDailyMcqStatus")return getTelegramDailyMcqStatus_(getUser(data),args);
  if(action==="setTelegramDailyMcqCompletion")return setTelegramDailyMcqCompletion_(getUser(data),args);
  if(action==="getTelegramChecklist")return getTelegramChecklist_(getUser(data),args);
  if(action==="getTelegramChecklistHistory")return getTelegramChecklistHistory_(getUser(data),args);
  if(action==="toggleTelegramChecklist")return toggleTelegramChecklist_(getUser(data),args);
  if(action==="setTelegramChecklist")return setTelegramChecklist_(getUser(data),args);
  if(action==="getSentNotificationKeys")return getSentNotificationKeys();
  if(action==="claimNotification")return claimNotification(args);
  if(action==="markNotificationSent")return markNotificationSent(args);
  if(action==="activateGeminiMcqPool")return activateGeminiMcqPool_(args);
  if(action==="getGeminiMcqSchedulerState")return getGeminiMcqSchedulerState_(args);
  if(action==="saveGeminiMcqSchedulerState")return saveGeminiMcqSchedulerState_(args);
  if(action==="appendGeminiMcqLog")return appendGeminiMcqLog_(args);
  if(action==="appendGeminiApiUsage")return appendGeminiApiUsage_(args);
  if(action==="appendSystemIssueLog")return appendSystemIssueLog_(args);
  if(action==="getWeeklyReportsForDelivery")return {ok:true,reports:getWeeklyReports_(),sent:args[0]&&args[0].weekStart?weeklyReportSent_(args[0].weekStart):false};
  if(action==="markWeeklyReportSent")return markWeeklyReportSent_(args[0]&&args[0].weekStart);
  // These narrowly scoped actions are authenticated by the Netlify-to-Apps-Script secret.
  // No student session is needed before a discoverable credential identifies its owner.
  if(action==="passkeyLoginDirectory")return passkeyLoginDirectory_();
  if(action==="passkeyLoginRateLimit")return passkeyLoginRateLimit_(args);
  if(action==="saveAnonymousPasskeyChallenge")return savePasskeyChallenge({id:"PASSKEY_LOGIN"},args);
  if(action==="consumeAnonymousPasskeyChallenge")return consumePasskeyChallenge({id:"PASSKEY_LOGIN"},args);
  if(action==="preparePasskeyLoginVerification")return preparePasskeyLoginVerification_(args);
  const user=getUser(data);
  if(action==="finalizePasskeyLogin")return finalizePasskeyLogin_(user,args);
  if(action==="adminSpreadsheetCleanupPreview")return adminSpreadsheetCleanupPlan_(user);
  if(action==="adminSpreadsheetCleanupRun")return adminSpreadsheetCleanupRun_(user,args);
  // Calendar action aliases support older and newer Netlify dashboard builds.
  if(["googleCalendarStatus","getGoogleCalendarStatus","googleCalendarGetStatus","calendarStatus"].includes(action)) return googleCalendarStatus_(user);
  if(["googleCalendarSetEmail","setGoogleCalendarEmail","googleCalendarRegister"].includes(action)) return googleCalendarSetEmail_(user,args);
  if(["googleCalendarSync","syncGoogleCalendar","calendarSync"].includes(action)) return googleCalendarSync_(user,args);
  if(action==="googleCalendarFinalizeSync") return googleCalendarFinalizeSync_(user,args);
  if(action==="googleCalendarFinalizeSyncStep") return googleCalendarFinalizeSyncStep_(user,args);
  if(action==="googleCalendarAbortSync") return googleCalendarAbortSync_(user,args);
  if(action==="googleCalendarSyncLockStatus") return {ok:true,syncLock:googleCalendarSyncLockStatus_(user)};
  if(action==="googleCalendarClearSchedule") return googleCalendarClearSchedule_(user);
  if(action==="googleCalendarStopAllSyncLocks")return googleCalendarStopAllSyncLocks_(user);
  if(["googleCalendarDiagnostics","getGoogleCalendarDiagnostics"].includes(action)) {
    requireAdmin_(user);
    return googleCalendarDiagnostics_();
  }
  if(action==="getWeeklyReports")return {ok:true,reports:getWeeklyReportsForStudent_(user),sent:args[0]&&args[0].weekStart?weeklyReportSent_(args[0].weekStart):false};
  if(action==="authenticate")return {ok:true,id:user.id,name:user.name,username:user.username,isAdmin:user.isAdmin,kdfSalt:getKdfSalt_()};
  if(action==="storageDiagnostics")return storageDiagnostics(user);
  if(action==="repairSentNotificationsHeader")return repairSentNotificationsHeader_(user);
  if(action==="resetDailyMcqProgress")return resetDailyMcqProgress_(user,args);
  if(action==="getGeminiMcqLogs")return getGeminiMcqLogs_(user,args);
  if(action==="getGeminiApiDailyUsage")return getGeminiApiDailyUsage_(user,args);
  if(action==="getSystemIssueLogs")return getSystemIssueLogs_(user,args);
  if(action==="resolveSystemIssue")return resolveSystemIssue_(user,args);
  if(action==="getGeminiCsatRetryState")return getGeminiCsatRetryState_(user,args);
  if(action==="saveGeminiCsatRetryState")return saveGeminiCsatRetryState_(user,args);
  if(action==="getGeminiCsatPool")return getGeminiCsatPool_(user,args);
  if(action==="saveGeminiCsatPool")return saveGeminiCsatPool_(user,args);
  if(action==="importManualGeminiCsatBank")return importManualGeminiCsatBank_(user,args);
  if(action==="importManualGeminiGsBank")return importManualGeminiGsBank_(user,args);
  if(action==="diagnoseDailyGsBank")return diagnoseDailyGsBank_(user,args);
  if(action==="readDailyCsatBatch")return readDailyCsatBatch_(user,args);
  if(action==="publishCurrentAffairsQuestionBank")return publishCurrentAffairsQuestionBank_(user,args);
  if(action==="deleteCurrentAffairsQuestionBank")return deleteCurrentAffairsQuestionBank_(user,args);
  if(action==="getCurrentAffairsQuestionBankStatus")return getCurrentAffairsQuestionBankStatus_(args);
  if(action==="prepareCurrentAffairsDailyBank")return prepareCurrentAffairsDailyBank_(args);
  if(action==="readDailyCurrentAffairsBatch")return readDailyCurrentAffairsBatch_(user,args);
  if(action==="getGeminiMcqPool")return getGeminiMcqPool_(user,args);
  if(action==="saveGeminiMcqPool")return saveGeminiMcqPool_(user,args);
  if(action==="readDailyMcqBatch")return readDailyMcqBatch_(user,args);
  if(action==="claimGeminiMcqBatch")return claimGeminiMcqBatch_(user,args);
  if(action==="getGeminiMcqQuota")return getGeminiMcqQuota_(user);
  if(action==="reserveGeminiMcqQuota")return reserveGeminiMcqQuota_(user);
  if(action==="commitGeminiMcqQuota")return commitGeminiMcqQuota_(user,args[0],args[1]);
  if(action==="releaseGeminiMcqQuota")return releaseGeminiMcqQuota_(user,args[0],args[1]);
  if(action==="studyTimer")return studyTimer(user,args);
  if(action==="getTelegramProfile")return getTelegramProfile(user);
  if(action==="saveTelegramProfile")return saveTelegramProfile(user,args);
  if(action==="saveTelegramProfilePhoto")return saveTelegramProfilePhoto(user,args);
  if(action==="getTelegramTimerPanel")return getTelegramTimerPanel_(user,args);
  if(action==="saveTelegramTimerPanel")return saveTelegramTimerPanel_(user,args);
  if(action==="prepareAdminReset")return prepareAdminReset_(user,args);
  if(action==="cancelAdminReset")return cancelAdminReset_(user,args);
  if(action==="adminReset")return adminReset(user,args);
  if(action==="getWeeklyTimerSummary")return getWeeklyTimerSummary(user,args);
  if(action==="getTimerHistory")return getTimerHistory(user,args);
  if(action==="saveWeeklyReportSnapshot")return saveWeeklyReportSnapshot(user,args);
  if(action==="listRecords")return listRecords(user);
  if(action==="publishGroupStats")return publishGroupStats(user,args);
  if(action==="saveRecord")return saveRecord(user,args);
  if(action==="updateRecord"||action==="deleteRecord")return updateOrDeleteRecord(user,action,args);
  if(action==="getPreviousChecklistAccessCodeStatus")return getPreviousChecklistAccessCodeStatus_(user);
  if(action==="savePreviousChecklistAccessCode")return savePreviousChecklistAccessCode_(user,args);
  if(action==="clearPreviousChecklistAccessCode")return clearPreviousChecklistAccessCode_(user);
  if(action==="setPreviousDayChecklist")return setPreviousDayChecklist_(user,args);
  if(action==="getAdminSettings")return getAdminSettings(user);
  if(action==="saveTelegramDailyPlan")return saveTelegramDailyPlan_(user,args);
  if(action==="saveAdminSettings")return saveAdminSettings(user,args);
  if(action==="listPasskeys")return listPasskeys(user);
  if(action==="savePasskeyChallenge")return savePasskeyChallenge(user,args);
  if(action==="consumePasskeyChallenge")return consumePasskeyChallenge(user,args);
  if(action==="savePasskey")return savePasskey(user,args);
  if(action==="updatePasskeyCounter")return updatePasskeyCounter(user,args);
  if(action==="savePasskeyKeyWrap")return savePasskeyKeyWrap(user,args);
  if(action==="getPasskeyKeyWrap")return getPasskeyKeyWrap(user,args);
  if(action==="createPasskeyRecoveryRequest")return createPasskeyRecoveryRequest(user,args);
  if(action==="listPasskeyRecoveryRequests")return listPasskeyRecoveryRequests(user);
  if(action==="getPasskeyRecoveryStatus")return getPasskeyRecoveryStatus(user,args);
  if(action==="consumeApprovedPasskeyRecovery")return consumeApprovedPasskeyRecovery(user,args);
  if(action==="inspectPasskeyRecoveryRequest")return inspectPasskeyRecoveryRequest(user,args);
  if(action==="approvePasskeyRecoveryRequest")return approvePasskeyRecoveryRequest(user,args);
  if(action==="revokePasskey")return revokePasskey(user,args);
  throw new Error("Unknown Apps Script action.");
}

/** Admin cleanup. Archive duplicate rows before removal; never touches claims, banks, encrypted records or calendar events. */
function adminSpreadsheetCleanupPlan_(user) {
  requireAdmin_(user); const ss=getDatabase();
  const specs=[
    {name:TELEGRAM_CHECKLIST_SHEET,headers:5,key:r=>[r[0],r[1],r[2]].map(String).join("\u001f"),label:"Telegram checklist duplicate user/date/task rows"},
    {name:WEEKLY_REPORT_SHEET,headers:6,key:r=>[r[0],r[2]].map(String).join("\u001f"),label:"Weekly report duplicate week/student snapshots"},
    {name:GEMINI_MCQ_REGISTRY_SHEET_,headers:9,key:r=>[r[1],r[2],r[3]].map(String).join("\u001f"),label:"Gemini registry duplicate bank/date/day rows"}
  ];
  const items=specs.map(x=>{const sh=ss.getSheetByName(x.name);if(!sh||sh.getLastRow()<3)return {sheet:x.name,label:x.label,rows:0,duplicates:0};const a=sh.getRange(2,1,sh.getLastRow()-1,Math.max(x.headers,sh.getLastColumn())).getValues(),seen=new Set();let duplicates=0;a.forEach(r=>{if(r.every(v=>v===""||v===null))return;const k=x.key(r);if(seen.has(k))duplicates++;else seen.add(k);});return {sheet:x.name,label:x.label,rows:a.length,duplicates};});
  return {ok:true,mode:"preview",safeToRepair:items.reduce((n,x)=>n+x.duplicates,0),items,protectedSheets:["EncryptedRecords","GEMINI_MCQ_CLAIMS","CURRENT_AFFAIRS_CLAIMS","CURRENT_AFFAIRS_DAILY","CURRENT_AFFAIRS_QBANK","GEMINI_MCQ_POOL","GEMINI_CSAT_POOL","PYQRepositoryV1","GoogleCalendarEventRegistry calendar events"],note:"Preview only. Cleanup archives duplicate rows before removing them. Claims, question banks, calendar events and encrypted records are not modified."};
}
function adminSpreadsheetCleanupRun_(user,args) {
  requireAdmin_(user);if(String((args[0]||{}).confirmation||"")!=="CLEANUP SAFE DUPLICATES")throw new Error('Type "CLEANUP SAFE DUPLICATES" to confirm.');
  const lock=LockService.getScriptLock();lock.waitLock(20000);try{const ss=getDatabase(),name="AdminCleanupArchive";let archive=ss.getSheetByName(name);if(!archive){archive=ss.insertSheet(name);archive.appendRow(["ArchivedAt","SourceSheet","OriginalRow","RowJSON","CleanupKey"]);archive.setFrozenRows(1);}
    const specs=[{name:TELEGRAM_CHECKLIST_SHEET,headers:5,key:r=>[r[0],r[1],r[2]].map(String).join("\u001f")},{name:WEEKLY_REPORT_SHEET,headers:6,key:r=>[r[0],r[2]].map(String).join("\u001f")},{name:GEMINI_MCQ_REGISTRY_SHEET_,headers:9,key:r=>[r[1],r[2],r[3]].map(String).join("\u001f")}],summary=[];
    specs.forEach(x=>{const sh=ss.getSheetByName(x.name);if(!sh||sh.getLastRow()<3){summary.push({sheet:x.name,archived:0});return;}const width=Math.max(x.headers,sh.getLastColumn()),a=sh.getRange(2,1,sh.getLastRow()-1,width).getValues(),seen=new Set(),remove=[];for(let i=a.length-1;i>=0;i--){const r=a[i];if(r.every(v=>v===""||v===null))continue;const k=x.key(r);if(seen.has(k))remove.push({row:i+2,values:r,key:k});else seen.add(k);}if(remove.length){const stamp=new Date().toISOString(),rows=remove.map(v=>[stamp,x.name,v.row,JSON.stringify(v.values),v.key]);archive.getRange(archive.getLastRow()+1,1,rows.length,5).setValues(rows);SpreadsheetApp.flush();remove.sort((a,b)=>b.row-a.row).forEach(v=>sh.deleteRow(v.row));}summary.push({sheet:x.name,archived:remove.length});});SpreadsheetApp.flush();return {ok:true,mode:"complete",summary,archiveSheet:name,note:"Duplicate rows archived before removal. Claims, question banks, encrypted records and calendar events were not intentionally modified."};
  }finally{lock.releaseLock();}
}

function doPost(e) {
  let action = "unknown";
  let bodyLength = 0;
  let requestId = Utilities.getUuid();
  try {
    const rawBody = e && e.postData && typeof e.postData.contents === "string"
      ? e.postData.contents
      : "";
    bodyLength = rawBody.length;

    if (!rawBody) {
      console.error("Apps Script received an empty POST body. Request: " + requestId);
      return jsonResponse({
        ok: false,
        error: "Empty POST body received by Apps Script.",
        diagnostic: { requestId: requestId, action: "unknown", bodyLength: 0, parsed: false }
      });
    }

    let data;
    try {
      data = JSON.parse(rawBody);
    } catch (parseError) {
      console.error("Apps Script received invalid JSON. Request: " + requestId + " | " + String(parseError.message || parseError));
      return jsonResponse({
        ok: false,
        error: "Invalid JSON request body.",
        diagnostic: { requestId: requestId, action: "unknown", bodyLength: bodyLength, parsed: false }
      });
    }

    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return jsonResponse({
        ok: false,
        error: "POST body must be a JSON object.",
        diagnostic: { requestId: requestId, action: "unknown", bodyLength: bodyLength, parsed: false }
      });
    }

    action = String(data.action || "unknown").trim();
    if (!action || action === "unknown") {
      console.error("Apps Script request has no action field. Request: " + requestId + " | Body length: " + bodyLength);
      return jsonResponse({
        ok: false,
        error: "Missing action field in POST body.",
        diagnostic: { requestId: requestId, action: "unknown", bodyLength: bodyLength, parsed: true }
      });
    }

    const suppliedSecret = String(data.secret || "");
    const expectedSecret = getSecret();

    if (!constantTimeEqual_(suppliedSecret, expectedSecret)) {
      console.warn("Rejected unauthorised Apps Script request. Action: " + action + " | Request: " + requestId);
      return jsonResponse({ ok: false, error: "Unauthorized request.", diagnostic: { requestId: requestId, action: action } });
    }

    console.log("Apps Script request accepted. Action: " + action + " | Request: " + requestId);
    const result = handleAction(data);
    if (result && typeof result === "object" && !Array.isArray(result)) {
      result.requestDiagnostic = { requestId: requestId, action: action, bodyLength: bodyLength };
    }
    return jsonResponse(result);

  } catch (error) {
    const message = String(error && error.message || error);
    const stack = String(error && error.stack || "");
    console.error(
      "Apps Script API failure. Action: " + action +
      " | Request: " + requestId +
      " | Error: " + message +
      " | Stack: " + stack
    );
    try { if(action!=="appendSystemIssueLog") appendSystemIssueLog_([{severity:"ERROR",source:"Apps Script",stage:"Action execution",action,status:"failed",requestId,message}]); } catch(logError) { console.warn("System issue ledger write failed."); }

    return jsonResponse({
      ok: false,
      error: message || "Request failed.",
      diagnostic: { requestId: requestId, action: action, bodyLength: bodyLength, parsed: action !== "unknown" }
    });
  }
}
function doGet() {
  return jsonResponse({
    ok: true,
    service: APP_TITLE,
    endpoint: "Apps Script web app",
    message: "API is running. Authenticated POST requests are required.",
    postRequired: true,
    timestamp: new Date().toISOString()
  });
}
function authorizeCalendarApp() {
  const calendars = CalendarApp.getAllCalendars();

  Logger.log("Google Calendar access successful.");
  Logger.log("Visible calendars: " + calendars.length);

  return {
    ok: true,
    authorized: true,
    visibleCalendars: calendars.length
  };
}