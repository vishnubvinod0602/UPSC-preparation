/**
 * UPSC CSE STUDY GROUP — Google Apps Script backend
 * Compatible with the existing Netlify + Telegram OIDC architecture.
 *
 * Uses the original hardcoded Spreadsheet ID.
 * Keeps existing encrypted records and KDF_SALT unchanged.
 * Adds passkey credential/challenge storage for Phase 1.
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
const PASSKEY_SHEET = "PasskeyCredentials";
const WEEKLY_REPORT_SHEET = "WeeklyReportSnapshots";
const GOOGLE_CALENDAR_STUDENTS_SHEET = "GoogleCalendarStudents";
const GOOGLE_CALENDAR_SHARED_PROPERTY = "UPSC_SHARED_108_CALENDAR_ID";
const GOOGLE_CALENDAR_EVENT_REGISTRY_SHEET = "GoogleCalendarEventRegistry";
const WEEKLY_REPORT_HEADERS = ["WeekStart","WeekEnd","StudentId","StudentName","SnapshotJSON","UpdatedAt"];
const DEFAULT_SCHEDULE = {
  timezone: "Asia/Kolkata",
  daily: { enabled: true, time: "07:00" },
  csat: { enabled: true, time: "19:00" },
  revision: { enabled: true, time: "08:00" },
  mock: { enabled: true, time: "07:00", daysBefore: 1 }
};
const RECORD_HEADERS = ["CreatedAt","UpdatedAt","OwnerId","RecordType","RecordId","Ciphertext","IV"];
const META_HEADERS = ["Key","Value"];
const ALLOWED_RECORD_TYPES = ["progress","mock","error","csat","pyq","revision","syllabus","masterplan","csatmock","mri","groupstats"];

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
  return {timezone:"Asia/Kolkata",daily:{...DEFAULT_SCHEDULE.daily,...(saved.daily||{})},csat:{...DEFAULT_SCHEDULE.csat,...(saved.csat||{})},revision:{...DEFAULT_SCHEDULE.revision,...(saved.revision||{})},mock:{...DEFAULT_SCHEDULE.mock,...(saved.mock||{})}};
}
function validateSchedule(schedule) {
  const result={timezone:"Asia/Kolkata"};
  ["daily","csat","revision","mock"].forEach(key=>{
    const item=schedule&&schedule[key]?schedule[key]:{},time=String(item.time||"");
    if(!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time))throw new Error("Invalid time for "+key+".");
    result[key]={enabled:item.enabled===true,time};
    if(key==="mock"){const days=Number(item.daysBefore);if(!Number.isInteger(days)||days<0||days>14)throw new Error("Mock notice must be 0–14 days.");result.mock.daysBefore=days;}
  });
  return result;
}
function validateRecord(record) {
  if(!record||!ALLOWED_RECORD_TYPES.includes(String(record.recordType))||!record.ciphertext||!record.iv)throw new Error("Incomplete encrypted record.");
  if(String(record.ciphertext).length>90000||String(record.iv).length>100)throw new Error("Encrypted record is too large or invalid.");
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
    if (recordType === "masterplan" || recordType === "groupstats") return true;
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
      ciphertext: String(row[5]), iv: String(row[6])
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
  if(String(record.recordType)==="masterplan")requireAdmin_(user);
  const now=new Date().toISOString(),id=Utilities.getUuid(),lock=LockService.getScriptLock();lock.waitLock(10000);
  try{getSheet(RECORDS_SHEET).appendRow([now,now,user.id,record.recordType,id,record.ciphertext,record.iv]);}
  finally{lock.releaseLock();}
  return {ok:true,recordId:id};
}
function updateOrDeleteRecord(user,action,args) {
  const recordId=String(args[0]||""),sheet=getSheet(RECORDS_SHEET),rows=getRecordRows();
  const index=rows.findIndex(row=>String(row[4])===recordId);if(index<0)throw new Error("Record not found.");
  const row=rows[index],sheetRow=index+2,ownerId=String(row[2]),existingType=String(row[3]);
  if(existingType==="groupstats")throw new Error("Group comparison snapshots are managed by the dedicated publish action.");
  if(existingType==="masterplan"){requireAdmin_(user);if(ownerId!==user.id)throw new Error("The shared master plan must remain owned by the administrator.");}
  else if(ownerId!==user.id)throw new Error("You can modify only your own records.");
  if(action==="deleteRecord"){sheet.deleteRow(sheetRow);return {ok:true};}
  const record=args[1];validateRecord(record);if(existingType!==String(record.recordType))throw new Error("Record type cannot be changed.");
  sheet.getRange(sheetRow,2,1,6).setValues([[new Date().toISOString(),row[2],row[3],row[4],record.ciphertext,record.iv]]);
  return {ok:true};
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
        if (status === "claimed" && Number.isFinite(age) && age < 10 * 60 * 1000)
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
function listPasskeys(user) {
  const sheet=getPasskeySheet_(),last=sheet.getLastRow();if(last<2)return {ok:true,credentials:[]};
  const rows=sheet.getRange(2,1,last-1,PASSKEY_HEADERS.length).getValues();
  return {ok:true,credentials:rows.filter(r=>String(r[0])===user.id).map(r=>({
    credentialId:String(r[1]),publicKey:String(r[2]),counter:Number(r[3]||0),
    transports:JSON.parse(String(r[4]||"[]")),deviceType:String(r[5]||"unknown"),
    backedUp:String(r[6])==="true"||r[6]===true,prfSalt:String(r[7]||"")
  }))};
}
function savePasskeyChallenge(user,args) {
  const item=args[0]||{},purpose=String(item.purpose||"");
  if(!["registration","authentication"].includes(purpose)||!item.challenge||!Number.isFinite(Number(item.expiresAt)))throw new Error("Invalid passkey challenge.");
  const key="WEBAUTHN_"+purpose.toUpperCase()+"_"+user.id;
  PropertiesService.getScriptProperties().setProperty(key,JSON.stringify({
    challenge:String(item.challenge),prfSalt:String(item.prfSalt||""),expiresAt:Number(item.expiresAt)
  }));
  return {ok:true};
}
function consumePasskeyChallenge(user,args) {
  const purpose=String((args[0]||{}).purpose||"");
  if(!["registration","authentication"].includes(purpose))throw new Error("Invalid passkey challenge purpose.");
  const props=PropertiesService.getScriptProperties(),key="WEBAUTHN_"+purpose.toUpperCase()+"_"+user.id;
  const raw=props.getProperty(key);props.deleteProperty(key);
  if(!raw)return {ok:true};
  try{return {ok:true,...JSON.parse(raw)};}catch(e){return {ok:true};}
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
  return {ok:true};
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
    const actual = lastRow > 0
      ? sh.getRange(1, 1, 1, required[name].length).getDisplayValues()[0]
      : [];
    sheets[name] = {
      exists: true,
      lastRow: lastRow,
      dataRows: Math.max(0, lastRow - 1),
      headersMatch: required[name].every((h, i) => String(actual[i] || "").trim() === h)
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
  if (!sheet) { sheet = ss.insertSheet(TIMER_LOG_SHEET); sheet.appendRow(TIMER_LOG_HEADERS); sheet.setFrozenRows(1); }
  return sheet;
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
    const targets = [RECORDS_SHEET, TIMER_LOG_SHEET, WEEKLY_REPORT_SHEET, SENT_SHEET];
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
    if (action === "start") {
      if (state.status === "idle") {
        state = { mode, status: "running", sessionId: Utilities.getUuid(), startedAt: new Date(now).toISOString(), segmentStartedAt: now, accumulatedMs: 0 };
        writeTimerState_(mode, user, state);
      }
    } else if (action === "pause") {
      if (state.status === "running") {
        state.accumulatedMs = timerElapsedMs_(state, now);
        state.status = "paused"; state.segmentStartedAt = 0;
        writeTimerState_(mode, user, state);
      }
    } else if (action === "resume") {
      if (state.status === "paused") {
        state.status = "running";
        state.segmentStartedAt = now;
        writeTimerState_(mode, user, state);
      }
    } else if (action === "stop") {
      if (state.status !== "idle") {
        const duration = timerElapsedMs_(state, now);
        timerLogSheet_().appendRow([state.sessionId, mode, mode === "individual" ? user.id : "SHARED", state.startedAt, new Date(now).toISOString(), duration, new Date(now).toISOString()]);
        state = emptyTimerState_(mode);
        writeTimerState_(mode, user, state);
      }
    }
    return { ok: true, timer: publicTimerState_(state, now), controls: "Any authenticated student may control the shared timer; individual timers are account-specific." };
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
  const clean = { weekStart: weekStart, weekEnd: weekEnd, studentName: String(user.name || user.username || "Student").slice(0,80) };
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
  let rowIndex = -1;
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][0]) === snapshot.weekStart && String(values[i][2]) === String(user.id)) { rowIndex = i + 1; break; }
  }
  const row = [snapshot.weekStart, snapshot.weekEnd, String(user.id), snapshot.studentName, JSON.stringify(snapshot), now];
  if (rowIndex > 0) sheet.getRange(rowIndex, 1, 1, row.length).setValues([row]);
  else sheet.appendRow(row);
  return { ok: true, snapshot: snapshot, updatedAt: now };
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
  return withCalendarLock_(function(){
    const record=googleCalendarStudentRow_(user.id);let calendar=record.calendarId?CalendarApp.getCalendarById(record.calendarId):null;
    if(!calendar){calendar=CalendarApp.createCalendar("UPSC CSE · Personal · "+(user.name||user.id),{summary:"Personal UPSC preparation calendar",timeZone:"Asia/Kolkata"});}
    const values=[String(user.id),record.email,calendar.getId(),new Date().toISOString()];
    if(record.row)record.sheet.getRange(record.row,1,1,4).setValues([values]);else record.sheet.appendRow(values);
    if(record.email){try{calendar.addViewer(record.email);}catch(e){if(!String(e.message||e).toLowerCase().includes("already"))throw e;}}
    return calendar;
  });
}
function googleCalendarAddViewer_(calendar, email, label) {
  try {
    calendar.addViewer(email);
    console.log("Google Calendar sharing succeeded: " + label + " -> " + email);
    return { ok: true, alreadyShared: false };
  } catch (error) {
    const message = String(error && error.message || error);
    if (message.toLowerCase().includes("already")) {
      console.log("Google Calendar access already exists: " + label + " -> " + email);
      return { ok: true, alreadyShared: true };
    }
    console.error("Google Calendar sharing failed: " + label + " -> " + email + " | " + message);
    throw new Error("Could not share " + label + " with " + email + ": " + message);
  }
}

function googleCalendarSetEmail_(user,args) {
  const email = String(args[0] && args[0].email || "").trim().toLowerCase();
  if (!validGoogleEmail_(email)) throw new Error("Enter a valid Google account email address.");

  return withCalendarLock_(function() {
    const record = googleCalendarStudentRow_(user.id);
    const oldEmail = record.email;
    const registrations = googleCalendarStudentsSheet_().getDataRange().getValues();

    if (registrations.slice(1).some(function(row) {
      return String(row[0]) !== String(user.id) &&
        String(row[1] || "").trim().toLowerCase() === email;
    })) {
      throw new Error("That Google email is already assigned to the other student. Each student must use a separate Google account.");
    }

    const props = PropertiesService.getScriptProperties();
    let sharedId = props.getProperty(GOOGLE_CALENDAR_SHARED_PROPERTY);
    let shared = sharedId ? CalendarApp.getCalendarById(sharedId) : null;

    if (!shared) {
      shared = CalendarApp.createCalendar("UPSC CSE · Shared 108-Day Plan", {
        summary: "Shared UPSC CSE 108-day study plan for both students",
        timeZone: "Asia/Kolkata"
      });
      props.setProperty(GOOGLE_CALENDAR_SHARED_PROPERTY, shared.getId());
      console.log("Created shared UPSC calendar: " + shared.getId());
    }

    let personal = record.calendarId ? CalendarApp.getCalendarById(record.calendarId) : null;
    if (!personal) {
      personal = CalendarApp.createCalendar("UPSC CSE · Personal · " + (user.name || user.id), {
        summary: "Personal UPSC preparation calendar",
        timeZone: "Asia/Kolkata"
      });
      console.log("Created personal UPSC calendar for student " + user.id + ": " + personal.getId());
    }

    // Save the calendar ID first, but do not save the new email until every
    // required sharing operation succeeds. This makes a failed attempt retryable
    // without falsely reporting the student as connected.
    const sheet = googleCalendarStudentsSheet_();
    const pendingValues = [String(user.id), oldEmail || "", personal.getId(), new Date().toISOString()];
    if (record.row) {
      sheet.getRange(record.row, 1, 1, 4).setValues([pendingValues]);
    } else {
      sheet.appendRow(pendingValues);
    }

    console.log("Starting calendar registration for student " + user.id + " and email " + email);
    googleCalendarAddViewer_(personal, email, "personal calendar");
    googleCalendarAddViewer_(shared, email, "shared 108-day calendar");

    // Ensure the other registered student also has access to the shared plan.
    registrations.slice(1).forEach(function(row) {
      const otherStudentId = String(row[0] || "");
      const otherEmail = String(row[1] || "").trim().toLowerCase();
      if (otherStudentId !== String(user.id) && validGoogleEmail_(otherEmail)) {
        googleCalendarAddViewer_(shared, otherEmail, "shared 108-day calendar");
      }
    });

    // Commit the new email only after all sharing calls have succeeded.
    const committedValues = [String(user.id), email, personal.getId(), new Date().toISOString()];
    const current = googleCalendarStudentRow_(user.id);
    if (current.row) {
      current.sheet.getRange(current.row, 1, 1, 4).setValues([committedValues]);
    } else {
      sheet.appendRow(committedValues);
    }

    // Remove the previous address only after the new address has been granted access.
    if (oldEmail && oldEmail !== email) {
      try {
        personal.removeAccess(oldEmail);
        console.log("Removed previous personal-calendar access for " + oldEmail);
      } catch (error) {
        console.error("Could not remove previous personal-calendar access for " + oldEmail + ": " + String(error && error.message || error));
      }
      try {
        shared.removeAccess(oldEmail);
        console.log("Removed previous shared-calendar access for " + oldEmail);
      } catch (error) {
        console.error("Could not remove previous shared-calendar access for " + oldEmail + ": " + String(error && error.message || error));
      }
    }

    console.log("Calendar registration completed for student " + user.id + " and email " + email);
    return {
      ok: true,
      connected: true,
      email: email,
      sharedCalendarName: shared.getName(),
      personalCalendarName: personal.getName(),
      message: "Calendar access was granted. Google Calendar may require the recipient to accept the invitation or open the invitation using the registered Google account."
    };
  });
}
/**
 * Reapply expected permissions for a registered student.
 * CalendarApp does not provide a dependable ACL read-back method; this reports
 * successful addViewer calls or already-existing access, not an independent ACL audit.
 */
function googleCalendarEnsureStudentAccess_(user, record) {
  if (!record || !record.email || !validGoogleEmail_(record.email)) {
    throw new Error("A valid registered Google account email is required.");
  }
  const personal = record.calendarId ? CalendarApp.getCalendarById(record.calendarId) : null;
  if (!personal) throw new Error("The student's personal calendar is unavailable. Contact the administrator.");

  const shared = googleCalendarGetOrCreateShared_();
  const personalResult = googleCalendarAddViewer_(personal, record.email, "personal calendar");
  const sharedResult = googleCalendarAddViewer_(shared, record.email, "shared 108-day calendar");

  const otherStudents = [];
  const registrations = googleCalendarStudentsSheet_().getDataRange().getValues();
  registrations.slice(1).forEach(function(row) {
    const otherId = String(row[0] || "");
    const otherEmail = String(row[1] || "").trim().toLowerCase();
    if (otherId !== String(user.id) && validGoogleEmail_(otherEmail)) {
      const result = googleCalendarAddViewer_(shared, otherEmail, "shared 108-day calendar");
      otherStudents.push({ studentId: otherId, email: otherEmail, alreadyShared: result.alreadyShared });
    }
  });
  return {
    personalCalendarName: personal.getName(),
    sharedCalendarName: shared.getName(),
    personalAccess: personalResult,
    sharedAccess: sharedResult,
    otherRegisteredStudents: otherStudents
  };
}

function googleCalendarStatus_(user) {
  const record = googleCalendarStudentRow_(user.id);
  const connected = !!record.email && !!record.calendarId;
  if (!connected) {
    return {
      ok: true, connected: false, email: record.email || "",
      sharedCalendarReady: !!PropertiesService.getScriptProperties().getProperty(GOOGLE_CALENDAR_SHARED_PROPERTY),
      personalCalendarReady: !!record.calendarId, sharingRepairAttempted: false,
      message: "Register your Google account email before checking calendar access."
    };
  }
  // Do not wrap this call in withCalendarLock_: the shared-calendar helper
  // acquires its own script lock. Nested ScriptLock acquisition can time out.
  const access = googleCalendarEnsureStudentAccess_(user, googleCalendarStudentRow_(user.id));
  return {
    ok: true, connected: true, email: record.email,
    sharedCalendarReady: true, personalCalendarReady: true,
    sharingRepairAttempted: true, sharing: access,
    message: "Calendar sharing permissions were applied or were already present. The recipient may still need to accept the Google invitation."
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
  if(dayMatch){const day=Number(dayMatch[1]);if(day<1||day>108)throw new Error("Invalid shared plan day.");const expected=new Date(Date.UTC(2026,11,28+(day-1)));const expectedDate=Utilities.formatDate(expected,"UTC","yyyy-MM-dd");if(date!==expectedDate)throw new Error("Shared plan event date does not match its 108-day plan day.");return;}
  const mockMatch=key.match(/^scheduled-gs-mock-(\d{1,2})$/);
  const mockDates=["2027-04-15","2027-04-18","2027-04-21","2027-04-24","2027-04-27","2027-04-30","2027-05-03","2027-05-06","2027-05-09","2027-05-12","2027-05-15","2027-05-18"];
  if(mockMatch&&Number(mockMatch[1])>=1&&Number(mockMatch[1])<=mockDates.length&&date===mockDates[Number(mockMatch[1])-1])return;
  throw new Error("This event is not an approved shared 108-day plan event.");
}
function googleCalendarEventRegistry_() {
  const ss=getDatabase();let sheet=ss.getSheetByName(GOOGLE_CALENDAR_EVENT_REGISTRY_SHEET);
  if(!sheet){sheet=ss.insertSheet(GOOGLE_CALENDAR_EVENT_REGISTRY_SHEET);sheet.appendRow(["CalendarId","ScopeOwner","SourceKey","EventId","Marker","UpdatedAt"]);sheet.setFrozenRows(1);}
  return sheet;
}
function googleCalendarUpsertAllDay_(calendar,item,identity) {
  const date=googleCalendarDate_(item.date),registry=googleCalendarEventRegistry_();
  const key=Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,String(identity)+":"+String(item.sourceKey))).replace(/=+$/g,"");
  const marker="UPSC_APP_KEY:"+key,calendarId=calendar.getId();
  const rows=registry.getDataRange().getValues();let row=0,event=null;
  for(let i=1;i<rows.length;i++)if(String(rows[i][0])===calendarId&&String(rows[i][1])===String(identity)&&String(rows[i][2])===String(item.sourceKey)){row=i+1;try{event=calendar.getEventById(String(rows[i][3]));}catch(e){event=null;}break;}
  if(event){event.setTitle(String(item.summary||"UPSC study event"));event.setDescription((String(item.description||"")+"\n\n"+marker).trim());event.setAllDayDate(date);}
  else {
    const matches=calendar.getEventsForDay(date).filter(e=>String(e.getDescription()||"").split("\n").includes(marker));
    if(matches.length){event=matches[0];event.setTitle(String(item.summary||"UPSC study event"));event.setDescription((String(item.description||"")+"\n\n"+marker).trim());matches.slice(1).forEach(e=>e.deleteEvent());}
    else event=calendar.createAllDayEvent(String(item.summary||"UPSC study event"),date,{description:(String(item.description||"")+"\n\n"+marker).trim()});
  }
  const values=[calendarId,String(identity),String(item.sourceKey),event.getId(),marker,new Date().toISOString()];
  if(row)registry.getRange(row,1,1,6).setValues([values]);else registry.appendRow(values);
  return marker;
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

function googleCalendarSync_(user,args) {
  const record=googleCalendarStudentRow_(user.id);
  if(!record.email||!record.calendarId)throw new Error("Enter your Google account email and save calendar access before syncing.");
  const events=args[0]&&Array.isArray(args[0].events)?args[0].events:[];
  if(events.length>500)throw new Error("Calendar sync accepts up to 500 events.");
  // Do not wrap this call in withCalendarLock_: the shared-calendar helper
  // acquires its own script lock. Nested ScriptLock acquisition can time out.
  const access = googleCalendarEnsureStudentAccess_(user, googleCalendarStudentRow_(user.id));
  const shared=googleCalendarGetOrCreateShared_(),personal=CalendarApp.getCalendarById(record.calendarId);
  if(!personal)throw new Error("Your individual Google Calendar is unavailable. Contact the administrator.");
  const sharedMarkers=new Set(),personalMarkers=new Set();let sharedCount=0,personalCount=0;
  events.forEach((item,i)=>{
    if(!item||typeof item!=="object")throw new Error("Invalid calendar event at position "+(i+1)+".");
    const sourceKey=String(item.sourceKey||"").slice(0,300),date=String(item.date||"");googleCalendarDate_(date);
    if(!sourceKey)throw new Error("Invalid calendar event at position "+(i+1)+".");
    const normalized={sourceKey,date,summary:String(item.summary||"UPSC study event").slice(0,250),description:String(item.description||"").slice(0,1500)};
    if(item.scope==="shared") {googleCalendarValidateShared_(normalized);sharedMarkers.add(googleCalendarUpsertAllDay_(shared,normalized,"shared"));sharedCount++;}
    else if(item.scope==="personal") {
      if(!/^personal-(progress|mock|csat|pyq|revision|error)-[A-Za-z0-9_-]{1,260}$/.test(sourceKey))throw new Error("Invalid personal event key.");
      personalMarkers.add(googleCalendarUpsertAllDay_(personal,normalized,String(user.id)));personalCount++;
    } else throw new Error("Invalid calendar event scope.");
  });
  const removedShared=googleCalendarRemoveStale_(shared,"shared",sharedMarkers);
  const removedPersonal=googleCalendarRemoveStale_(personal,String(user.id),personalMarkers);
  return {ok:true,connected:true,email:record.email,sharingRepairAttempted:true,sharing:access,sharedSynced:sharedCount,personalSynced:personalCount,removedShared,removedPersonal,synced:sharedCount+personalCount,message:sharedCount+" shared 108-day events and "+personalCount+" personal events synced. Calendar sharing was reapplied or already present. Removed "+(removedShared+removedPersonal)+" obsolete app-managed events."};
}

function handleAction(data) {
  const action=String(data.action||""),args=Array.isArray(data.args)?data.args:[];
  if(action==="health")return {ok:true,service:APP_TITLE,authenticated:true,postRequired:true};
  if(action==="getSchedule")return {ok:true,schedule:getSchedule(getMeta("TELEGRAM_SCHEDULE"))};
  if(action==="getSentNotificationKeys")return getSentNotificationKeys();
  if(action==="claimNotification")return claimNotification(args);
  if(action==="markNotificationSent")return markNotificationSent(args);
  if(action==="getWeeklyReportsForDelivery")return {ok:true,reports:getWeeklyReports_(),sent:args[0]&&args[0].weekStart?weeklyReportSent_(args[0].weekStart):false};
  if(action==="markWeeklyReportSent")return markWeeklyReportSent_(args[0]&&args[0].weekStart);
  const user=getUser(data);
  // Calendar action aliases support older and newer Netlify dashboard builds.
  if(["googleCalendarStatus","getGoogleCalendarStatus","googleCalendarGetStatus","calendarStatus"].includes(action)) return googleCalendarStatus_(user);
  if(["googleCalendarSetEmail","setGoogleCalendarEmail","googleCalendarRegister"].includes(action)) return googleCalendarSetEmail_(user,args);
  if(["googleCalendarSync","syncGoogleCalendar","calendarSync"].includes(action)) return googleCalendarSync_(user,args);
  if(["googleCalendarDiagnostics","getGoogleCalendarDiagnostics"].includes(action)) {
    requireAdmin_(user);
    return googleCalendarDiagnostics_();
  }
  if(action==="getWeeklyReports")return {ok:true,reports:getWeeklyReportsForStudent_(user),sent:args[0]&&args[0].weekStart?weeklyReportSent_(args[0].weekStart):false};
  if(action==="authenticate")return {ok:true,id:user.id,name:user.name,username:user.username,isAdmin:user.isAdmin,kdfSalt:getKdfSalt_()};
  if(action==="storageDiagnostics")return storageDiagnostics(user);
  if(action==="studyTimer")return studyTimer(user,args);
  if(action==="prepareAdminReset")return prepareAdminReset_(user,args);
  if(action==="cancelAdminReset")return cancelAdminReset_(user,args);
  if(action==="adminReset")return adminReset(user,args);
  if(action==="getWeeklyTimerSummary")return getWeeklyTimerSummary(user,args);
  if(action==="saveWeeklyReportSnapshot")return saveWeeklyReportSnapshot(user,args);
  if(action==="listRecords")return listRecords(user);
  if(action==="publishGroupStats")return publishGroupStats(user,args);
  if(action==="saveRecord")return saveRecord(user,args);
  if(action==="updateRecord"||action==="deleteRecord")return updateOrDeleteRecord(user,action,args);
  if(action==="getAdminSettings")return getAdminSettings(user);
  if(action==="saveAdminSettings")return saveAdminSettings(user,args);
  if(action==="listPasskeys")return listPasskeys(user);
  if(action==="savePasskeyChallenge")return savePasskeyChallenge(user,args);
  if(action==="consumePasskeyChallenge")return consumePasskeyChallenge(user,args);
  if(action==="savePasskey")return savePasskey(user,args);
  if(action==="updatePasskeyCounter")return updatePasskeyCounter(user,args);
  throw new Error("Unknown Apps Script action.");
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