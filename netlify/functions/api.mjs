import * as XLSX from "xlsx";
import { getGeminiApiKeyEntries } from "./_gemini-api-keys.mjs";

import { adapt } from "./_compat.mjs";
import { getAppsScriptConfig, getAppsScriptSecret } from "./_apps-script-config.mjs";
import { csatBankMode } from "./_planner-routing.mjs";
import { jwtVerify, SignJWT } from "jose";
import { randomBytes, createHash, createCipheriv, createDecipheriv } from "node:crypto";
import {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse
} from "@simplewebauthn/server";

const ISSUER = "https://oauth.telegram.org";
const JWKS = new URL("https://oauth.telegram.org/.well-known/jwks.json");
// Set these per deployment context in Netlify. Production defaults are retained
// for the existing site; deploy previews must use their own matching RP ID/origin
// or passkey operations will intentionally fail rather than trust an arbitrary host.
const WEBAUTHN_RP_ID = String(process.env.WEBAUTHN_RP_ID || "").trim();
const WEBAUTHN_ORIGIN = String(process.env.WEBAUTHN_ORIGIN || "").trim();
const WEBAUTHN_RP_NAME = "UPSC CSE Study Group";

const DEFAULT_SCHEDULE = {
  timezone: "Asia/Kolkata",
  daily: { enabled: true, time: "07:00" },
  newspaper: { enabled: true, time: "06:30" },
  csat: { enabled: true, time: "19:00" },
  revision: { enabled: true, time: "08:00" },
  mock: { enabled: true, time: "07:00", daysBefore: 1 }
};


const MOCK_DATES = [
  "2027-04-15", "2027-04-19", "2027-04-23",
  "2027-04-27", "2027-05-01", "2027-05-05",
  "2027-05-09", "2027-05-13", "2027-05-17", "2027-05-20"
];

function env(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing Netlify environment variable: ${name}`);
  return value;
}

function parseCookies(header = "") {
  return Object.fromEntries(
    header.split(";").map(x => x.trim()).filter(Boolean).map(x => {
      const i = x.indexOf("=");
      return [
        decodeURIComponent(x.slice(0, i)),
        decodeURIComponent(x.slice(i + 1))
      ];
    })
  );
}

function currentIndiaIsoDate(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}


function json(statusCode, body, headers = {}) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...headers
    },
    body: JSON.stringify(body)
  };
}

function allowedIds() {
  const ids = env("ALLOWED_TELEGRAM_IDS")
    .split(",").map(x => x.trim()).filter(Boolean);

  if (
    ids.length !== 2 ||
    ids.some(x => !/^\d+$/.test(x)) ||
    new Set(ids).size !== 2
  ) {
    throw new Error(
      "ALLOWED_TELEGRAM_IDS must contain exactly two different numeric Telegram user IDs."
    );
  }

  return ids;
}

function adminId() {
  const id = env("ADMIN_TELEGRAM_ID").trim();

  if (!allowedIds().includes(id)) {
    throw new Error(
      "ADMIN_TELEGRAM_ID must be one of the two approved Telegram IDs."
    );
  }

  return id;
}

async function sessionUser(event) {
  const cookies = parseCookies(event.headers.cookie || "");
  const token = cookies.study_session;

  if (!token) throw new Error("Please sign in with Telegram.");

  const secret = new TextEncoder().encode(env("SESSION_SECRET"));

  const { payload } = await jwtVerify(token, secret, {
    issuer: "upsc-study-group",
    audience: "upsc-study-group"
  });

  const id = String(payload.tgId || "");

  if (!allowedIds().includes(id)) {
    throw new Error("This Telegram account is not approved.");
  }

  return {
    id,
    name: String(payload.name || ""),
    username: String(payload.username || ""),
    isAdmin: id === adminId(),
    sessionExpiresAt: Number(payload.exp || 0) * 1000,
    sessionId: `${Number(payload.iat || 0)}.${Number(payload.exp || 0)}`
  };
}

async function requireAdmin(event) {
  const user = await sessionUser(event);
  if (!user.isAdmin) throw new Error("Administrator access only.");
  return user;
}

async function requestAppsScriptFollowingRedirects(url, { method = "GET", bodyText = "" } = {}) {
  // Apps Script ContentService commonly responds to POST with HTTP 302 and a
  // script.googleusercontent.com URL. Browsers correctly follow that as GET;
  // preserving POST here breaks the one-time ContentService response URL.
  let currentUrl = new URL(url);
  let currentMethod = method;
  let currentBody = bodyText;
  const allowedHosts = new Set(["script.google.com", "script.googleusercontent.com"]);

  for (let hop = 0; hop <= 5; hop++) {
    if (currentUrl.protocol !== "https:" || !allowedHosts.has(currentUrl.hostname.toLowerCase())) {
      throw new Error("Apps Script returned a redirect to an untrusted URL.");
    }

    const response = await fetch(currentUrl, {
      method: currentMethod,
      redirect: "manual",
      headers: currentMethod === "POST" ? {
        "Content-Type": "application/json",
        "Accept": "application/json"
      } : { "Accept": "application/json" },
      ...(currentMethod === "POST" ? { body: currentBody } : {}),
      signal: AbortSignal.timeout(25000)
    });

    if (![301, 302, 303, 307, 308].includes(response.status)) return response;

    const location = response.headers.get("location");
    if (!location) throw new Error("Apps Script returned a redirect without a Location header.");
    if (hop === 5) throw new Error("Apps Script exceeded the maximum trusted redirect count.");

    // 303 always switches to GET. For POST, 301/302 follow browser semantics
    // and switch to GET. 307/308 preserve method and body exactly.
    if (response.status === 303 || ((response.status === 301 || response.status === 302) && currentMethod === "POST")) {
      currentMethod = "GET";
      currentBody = "";
    }
    currentUrl = new URL(location, currentUrl);
  }
  throw new Error("Apps Script redirect handling stopped unexpectedly.");
}

async function appsScript(action, args, user) {
  const config = getAppsScriptConfig();
  const secret = getAppsScriptSecret();
  let response;
  try {
    response = await requestAppsScriptFollowingRedirects(config.url, {
      method: "POST",
      bodyText: JSON.stringify({ secret, action, args, user })
    });
  } catch (error) {
    throw new Error(`[Apps Script network] Could not reach the deployed Web App: ${error.message || "network request failed"}`);
  }

  const responseText = await response.text();
  let data;
  try {
    data = JSON.parse(responseText);
  } catch {
    const contentType = response.headers.get("content-type") || "unknown";
    const preview = responseText.replace(/\s+/g, " ").slice(0, 180);
    throw new Error(
      `[Apps Script response] Expected JSON for action "${action}" but received HTTP ${response.status} (${contentType}). ` +
      `The Web App may not be deployed for access by the Netlify service. Response: ${preview || "(empty)"}`
    );
  }

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error(`[Apps Script response] Action "${action}" returned an unexpected JSON value.`);
  }
  if (!response.ok || data.ok === false) {
    const detail = data.error || data.message || `HTTP ${response.status}`;
    const requestId = data.diagnostic?.requestId || data.requestDiagnostic?.requestId;
    throw new Error(
      `[Apps Script ${response.status}] Action "${action}" failed: ${detail}` +
      (requestId ? ` (request ${requestId})` : "")
    );
  }
  return data;
}

function validateRecord(record) {
  const types = [
    "progress", "mock", "error", "csat", "pyq", "revision", "syllabus", "masterplan", "csatmock", "mri", "groupstats", "questionbank"
  ];

  if (
    !record ||
    !types.includes(String(record.recordType)) ||
    !record.ciphertext ||
    !record.iv
  ) {
    throw new Error("Incomplete encrypted record.");
  }

  if (
    String(record.ciphertext).length > 4500000 ||
    String(record.iv).length > 100
  ) {
    throw new Error("Encrypted record is too large or invalid.");
  }
}

function validateSchedule(schedule) {
  const result = { timezone: "Asia/Kolkata" };

  for (const key of ["daily", "newspaper", "csat", "revision", "mock"]) {
    const item = schedule?.[key] || DEFAULT_SCHEDULE[key] || {};
    const time = String(item.time || "");

    if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) {
      throw new Error(`Invalid time for ${key}.`);
    }

    result[key] = {
      enabled: item.enabled === true,
      time
    };

    if (key === "mock") {
      const days = Number(item.daysBefore);

      if (!Number.isInteger(days) || days < 0 || days > 14) {
        throw new Error("Mock notice must be 0–14 days.");
      }

      result.mock.daysBefore = days;
    }
  }

  return result;
}

async function telegramTimerSend(text) {
  // Timer announcements use the dedicated timer bot, never the notification bot.
  const token = env("TELEGRAM_TIMER_BOT_TOKEN");
  const chat = env("TELEGRAM_GROUP_CHAT_ID");

  const response = await fetch(
    `https://api.telegram.org/bot${token}/sendMessage`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chat,
        text,
        disable_web_page_preview: true
      })
    }
  );

  const data = await response.json();
  if (!response.ok || !data.ok) {
    throw new Error(data.description || "Timer bot group announcement failed.");
  }
}

async function telegramLoginBotSend(text) {
  // API diagnostics must go to the administrator's private chat, never the main group.
  const token = String(process.env.TELEGRAM_LOGIN_BOT_TOKEN || "").trim();
  const chat = String(process.env.TELEGRAM_DIAGNOSTIC_CHAT_ID || "").trim();
  if (!token || !chat) throw new Error("Private diagnostic chat is not configured.");
  const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chat, text: String(text).slice(0, 3900), disable_web_page_preview: true }),
    signal: AbortSignal.timeout(5000)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.ok) throw new Error(data.description || "Private diagnostic delivery failed.");
}

async function telegramSend(text) {
  const token = env("TELEGRAM_NOTIFY_BOT_TOKEN");
  const chat = env("TELEGRAM_GROUP_CHAT_ID");

  const response = await fetch(
    `https://api.telegram.org/bot${token}/sendMessage`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chat,
        text,
        disable_web_page_preview: true
      })
    }
  );

  const data = await response.json();

  if (!response.ok || !data.ok) {
    throw new Error(data.description || "Telegram send failed.");
  }
}

function cleanAlertText(value, max = 700) {
  return String(value || "")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/(Bearer\s+)[A-Za-z0-9._~-]+/gi, "$1[redacted]")
    .replace(/(token|secret|password|authorization)(\s*[:=]\s*)[^\s,;]+/gi, "$1$2[redacted]")
    .replace(/\s+/g, " ").trim().slice(0, max);
}

const publicOperationalAlertWindow = new Map();
function allowPublicOperationalAlert(ip) {
  const now = Date.now();
  const key = String(ip || "unknown").slice(0, 100);
  const previous = publicOperationalAlertWindow.get(key) || [];
  const recent = previous.filter(time => now - time < 60_000);
  if (recent.length >= 4) return false;
  recent.push(now);
  publicOperationalAlertWindow.set(key, recent);
  if (publicOperationalAlertWindow.size > 500) {
    for (const [entry, times] of publicOperationalAlertWindow) {
      if (!times.some(time => now - time < 60_000)) publicOperationalAlertWindow.delete(entry);
    }
  }
  return true;
}

async function sendSiteOperationalAlert(user, payload) {
  const kind = String(payload?.kind || "error");
  const allowedKinds = new Set(["error", "sync_start", "sync_progress", "sync_verification", "sync_success", "sync_failure"]);
  if (!allowedKinds.has(kind)) throw new Error("Invalid site alert type.");
  const title = cleanAlertText(payload?.title || (kind.startsWith("sync_") ? "Google Calendar sync" : "Website error"), 100);
  const detail = cleanAlertText(payload?.detail || "No additional details supplied.", 900);
  const stage = cleanAlertText(payload?.stage || "", 120);
  const timestamp = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "medium" }).format(new Date());
  const icon = kind === "sync_success" ? "✅" : kind === "sync_failure" || kind === "error" ? "🚨" : kind === "sync_start" ? "🔄" : "ℹ️";
  const message = [
    `${icon} UPSC STUDY WEBSITE · ${title}`,
    `User: ${cleanAlertText(user?.name || "Approved student", 80)}`,
    stage ? `Stage: ${stage}` : "",
    detail,
    `Time: ${timestamp} IST`
  ].filter(Boolean).join("\\n");
  await telegramLoginBotSend(message);
  return { ok: true };
}


function b64url(buffer) {
  return Buffer.from(buffer).toString("base64url");
}

function fromB64url(value) {
  return Buffer.from(String(value || ""), "base64url");
}

function assertWebAuthnConfig() {
  if (!WEBAUTHN_RP_ID || !WEBAUTHN_ORIGIN) throw new Error("WEBAUTHN_RP_ID and WEBAUTHN_ORIGIN must be configured in Netlify.");
  let origin;
  try { origin = new URL(WEBAUTHN_ORIGIN); } catch { throw new Error("WEBAUTHN_ORIGIN must be an absolute HTTPS origin."); }
  if (origin.protocol !== "https:" || origin.host !== WEBAUTHN_RP_ID) throw new Error("WEBAUTHN_ORIGIN host must exactly match WEBAUTHN_RP_ID.");
}

function credentialForWebAuthn(item) {
  return {
    id: item.credentialId,
    publicKey: fromB64url(item.publicKey),
    counter: Number(item.counter || 0),
    transports: Array.isArray(item.transports) ? item.transports : []
  };
}

async function passkeyRegistrationOptions(user, args = []) {
  assertWebAuthnConfig();
  const existing = await appsScript("listPasskeys", [], user);
  if ((existing.credentials || []).length) {
    const recoveryToken = String(args[0]?.recoveryToken || "");
    if (!/^[A-Za-z0-9_-]{32,128}$/.test(recoveryToken)) {
      throw new Error("Administrator-approved QR recovery is required before registering an additional passkey.");
    }
    await appsScript("consumeApprovedPasskeyRecovery", [{ token: recoveryToken }], user);
  }
  const challengeId = b64url(randomBytes(18));
  const options = await generateRegistrationOptions({
    rpName: WEBAUTHN_RP_NAME,
    rpID: WEBAUTHN_RP_ID,
    userID: new Uint8Array(createHash("sha256").update("upsc-passkey-user:" + user.id).digest()),
    userName: `telegram-${user.id}`,
    userDisplayName: user.name || `UPSC Student ${user.id}`,
    attestationType: "none",
    authenticatorSelection: {
      residentKey: "required",
      userVerification: "required"
    },
    excludeCredentials: (existing.credentials || []).map(item => ({
      id: item.credentialId,
      transports: item.transports || []
    })),
    supportedAlgorithmIDs: [-7, -257]
  });

  const prfSalt = b64url(randomBytes(32));
  await appsScript("savePasskeyChallenge", [{
    purpose: "registration",
    challengeId,
    challenge: options.challenge,
    prfSalt,
    expiresAt: Date.now() + 5 * 60 * 1000
  }], user);

  return { ...options, prfSalt, challengeId };
}

async function verifyPasskeyRegistration(user, response, challengeId) {
  const saved = await appsScript("consumePasskeyChallenge", [{ purpose: "registration", challengeId }], user);
  if (!saved.challenge || Number(saved.expiresAt) < Date.now()) {
    throw new Error("Passkey registration expired. Please try again.");
  }

  const verification = await verifyRegistrationResponse({
    response,
    expectedChallenge: saved.challenge,
    expectedOrigin: WEBAUTHN_ORIGIN,
    expectedRPID: WEBAUTHN_RP_ID,
    requireUserVerification: true
  });

  if (!verification.verified || !verification.registrationInfo) {
    throw new Error("Passkey registration could not be verified.");
  }

  const info = verification.registrationInfo;
  const credential = info.credential || {
    id: info.credentialID,
    publicKey: info.credentialPublicKey,
    counter: info.counter,
    transports: response.response?.transports || []
  };

  const credentialId = typeof credential.id === "string"
    ? credential.id
    : b64url(credential.id);
  const publicKey = b64url(credential.publicKey);

  await appsScript("savePasskey", [{
    credentialId,
    publicKey,
    counter: Number(credential.counter || 0),
    transports: credential.transports || response.response?.transports || [],
    deviceType: info.credentialDeviceType || "unknown",
    backedUp: info.credentialBackedUp === true,
    prfSalt: saved.prfSalt
  }], user);

  return { ok: true, verified: true, prfSalt: saved.prfSalt };
}

async function passkeyAuthenticationOptions(user) {
  assertWebAuthnConfig();
  const result = await appsScript("listPasskeys", [], user);
  const credentials = result.credentials || [];
  if (!credentials.length) {
    throw new Error("No passkey is registered for this Telegram account.");
  }

  const challengeId = b64url(randomBytes(18));
  const options = await generateAuthenticationOptions({
    rpID: WEBAUTHN_RP_ID,
    userVerification: "required",
    allowCredentials: credentials.map(item => ({
      id: item.credentialId,
      transports: item.transports || []
    }))
  });

  await appsScript("savePasskeyChallenge", [{
    purpose: "authentication",
    challengeId,
    challenge: options.challenge,
    expiresAt: Date.now() + 5 * 60 * 1000
  }], user);

  return {
    ...options,
    challengeId,
    prfCredentials: credentials.map(item => ({
      credentialId: item.credentialId,
      prfSalt: item.prfSalt
    }))
  };
}

async function verifyPasskeyAuthentication(user, response, challengeId) {
  const saved = await appsScript("consumePasskeyChallenge", [{ purpose: "authentication", challengeId }], user);
  if (!saved.challenge || Number(saved.expiresAt) < Date.now()) {
    throw new Error("Passkey authentication expired. Please try again.");
  }

  const result = await appsScript("listPasskeys", [], user);
  const item = (result.credentials || []).find(
    entry => entry.credentialId === response.id
  );
  if (!item) throw new Error("This passkey is not registered to this account.");

  const verification = await verifyAuthenticationResponse({
    response,
    expectedChallenge: saved.challenge,
    expectedOrigin: WEBAUTHN_ORIGIN,
    expectedRPID: WEBAUTHN_RP_ID,
    credential: credentialForWebAuthn(item),
    requireUserVerification: true
  });

  if (!verification.verified) {
    throw new Error("Passkey authentication failed.");
  }

  await appsScript("updatePasskeyCounter", [{
    credentialId: item.credentialId,
    counter: verification.authenticationInfo.newCounter
  }], user);

  return { ok: true, verified: true };
}


async function googleCalendarStatus_(user) {
  return await appsScript("googleCalendarStatus", [], user);
}
async function googleCalendarSetEmail_(user,args) {
  const email=String(args[0]?.email||"").trim().toLowerCase();
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid Google account email address.");
  return await appsScript("googleCalendarSetEmail", [{email}], user);
}
async function googleCalendarClearSchedule_(user) {
  if(!user?.isAdmin) throw new Error("Administrator access only.");
  return await appsScript("googleCalendarClearSchedule", [], user);
}
async function googleCalendarSync_(user,args) {
  const payload=args[0]||{};
  const events=payload.events;
  if(!Array.isArray(events)||events.length<1||events.length>3) throw new Error("Calendar sync requires between 1 and 3 events per batch; empty batches are not allowed.");
  const batchIndex=Number(payload.batchIndex);
  const totalBatches=Number(payload.totalBatches);
  const syncId=String(payload.syncId||"").trim();
  if(!Number.isInteger(batchIndex)||batchIndex<0||!Number.isInteger(totalBatches)||totalBatches<1||batchIndex>=totalBatches||totalBatches>1000) throw new Error("Invalid calendar sync batch metadata.");
  if(!/^[A-Za-z0-9_-]{12,100}$/.test(syncId)) throw new Error("Invalid calendar sync session ID.");
  return await appsScript("googleCalendarSync", [{events,batchIndex,totalBatches,syncId}], user);
}
async function googleCalendarFinalizeSync_(user,args) {
  const payload=args[0]||{};
  const syncId=String(payload.syncId||"").trim();
  const totalBatches=Number(payload.totalBatches);
  if(!Number.isInteger(totalBatches)||totalBatches<1||totalBatches>1000) throw new Error("Invalid calendar finalization batch count.");
  if(!/^[A-Za-z0-9_-]{12,100}$/.test(syncId)) throw new Error("Invalid calendar sync session ID.");
  return await appsScript("googleCalendarFinalizeSync", [{syncId,totalBatches}], user);
}
async function googleCalendarFinalizeSyncStep_(user,args) {
  const payload=args[0]||{};
  const syncId=String(payload.syncId||"").trim();
  const totalBatches=Number(payload.totalBatches);
  if(!Number.isInteger(totalBatches)||totalBatches<1||totalBatches>1000) throw new Error("Invalid calendar finalization batch count.");
  if(!/^[A-Za-z0-9_-]{12,100}$/.test(syncId)) throw new Error("Invalid calendar sync session ID.");
  return await appsScript("googleCalendarFinalizeSyncStep", [{syncId,totalBatches}], user);
}
async function googleCalendarAbortSync_(user,args) {
  const syncId=String(args[0]?.syncId||"").trim();
  if(!/^[A-Za-z0-9_-]{12,100}$/.test(syncId)) throw new Error("Invalid calendar sync session ID.");
  return await appsScript("googleCalendarAbortSync", [{syncId}], user);
}
async function googleCalendarSyncLockStatus_(user) {
  return await appsScript("googleCalendarSyncLockStatus", [], user);
}
async function googleCalendarStopAllSyncLocks_(user) {
  if (!user || user.isAdmin !== true) throw new Error("Administrator access only.");
  return await appsScript("googleCalendarStopAllSyncLocks", [], user);
}

async function appsScriptPing() {
  const config = getAppsScriptConfig();
  const secret = getAppsScriptSecret();
  const response = await requestAppsScriptFollowingRedirects(config.url, {
    method: "POST",
    bodyText: JSON.stringify({ secret, action: "health", args: [], user: null })
  });
  const text = await response.text();
  let payload;
  try { payload = JSON.parse(text); }
  catch {
    throw new Error(`Apps Script authenticated health check returned non-JSON HTTP ${response.status}: ${text.replace(/\s+/g, " ").slice(0, 160) || "(empty)"}`);
  }
  if (!response.ok || payload?.ok !== true || payload?.service !== "UPSC CSE Study Group" || payload?.authenticated !== true) {
    throw new Error(`Apps Script authenticated health check failed (HTTP ${response.status}): ${String(payload?.error || "unexpected response")}`);
  }
  return { reachable: true, authenticated: true, httpStatus: response.status, service: payload.service };
}

function isRealIsoDateApi_(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ""))) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
function indiaDateApi_() {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

// Durable MCQ/CSAT diagnostics. The same administrator-visible GEMINI_MCQ_LOGS
// sheet records browser, API and scheduler failures; logging is best-effort and
// must never replace the original error or cause recursive reporting.
const MCQ_DIAGNOSTIC_ACTIONS = new Set([
  "getDailyConceptMcqBatch", "generateDailyConceptMcqBatch", "getDailyConceptMcqQuota",
  "getDailyCsatConceptBatch", "generateDailyCsatSet",
  "publishCurrentAffairsQuestionBank", "getGeminiMcqLogs", "getGeminiApiDailyUsage", "getSystemIssueLogs"
]);
function safeMcqDiagnostic(value, max = 500) {
  return String(value ?? "").replace(/(?:AIza[0-9A-Za-z_-]{20,}|Bearer\s+\S+|bot\d+:[A-Za-z0-9_-]+)/gi, "[REDACTED]")
    .replace(/(api[_-]?key|token|secret|password)\s*[:=]\s*[^\s,;]+/gi, "$1=[REDACTED]")
    .replace(/[\r\n\t]+/g, " ").slice(0, max);
}
async function persistMcqDiagnostic({ action, status = "error", detail, httpStatus = "", date = "", durationMs = 0 }) {
  try {
    await appsScript("appendGeminiMcqLog", [{
      date: safeMcqDiagnostic(date, 10), event: `api_${safeMcqDiagnostic(action, 45)}`,
      status: safeMcqDiagnostic(status, 30), httpStatus: safeMcqDiagnostic(httpStatus, 12),
      durationMs: Math.max(0, Number(durationMs) || 0), questionsSaved: 0,
      detail: safeMcqDiagnostic(detail, 500)
    }], { id: "0", name: "UPSC API Diagnostics", username: "api-diagnostics", isAdmin: false });
  } catch (loggingError) {
    console.error("[mcq-diagnostics] durable error log write failed:", safeMcqDiagnostic(loggingError?.message || loggingError, 180));
  }
}

async function handler(event) {
  // Keep the requested action available to the catch handler as well. A const
  // declared inside the try block is block-scoped and cannot be read in catch.
  let requestedAction = String(event?.queryStringParameters?.action || "").trim() || null;
  const requestStartedAt = Date.now();
  try {
    const requestUrl = new URL(event.rawUrl);
    requestedAction = requestUrl.searchParams.get("action");
    if (event.httpMethod === "GET" && requestedAction === "health") {
      const config = getAppsScriptConfig();
      const secret = String(process.env.NETLIFY_API_SECRET || "").trim();
      const requiredVariables = [
        "ADMIN_TELEGRAM_ID", "ALLOWED_TELEGRAM_IDS", "APPS_SCRIPT_URL", "NETLIFY_API_SECRET",
        "SESSION_SECRET", "TELEGRAM_GROUP_CHAT_ID", "TELEGRAM_LOGIN_BOT_TOKEN", "TELEGRAM_NOTIFY_BOT_TOKEN",
        "TELEGRAM_OIDC_CLIENT_ID", "TELEGRAM_OIDC_CLIENT_SECRET", "TELEGRAM_REDIRECT_URI",
        "TELEGRAM_TIMER_BOT_TOKEN", "TELEGRAM_WEBHOOK_SECRET", "WEBAUTHN_ORIGIN", "WEBAUTHN_RP_ID", "GEMINI_MODEL"
      ];
      const missingVariables = requiredVariables.filter(name => !String(process.env[name] || "").trim());
      const geminiAccounts = getGeminiApiKeyEntries();
      if (geminiAccounts.length === 0) missingVariables.push("GEMINI_API_KEY or GEMINI_API_KEY_BACKUP");
      const upstream = await appsScriptPing();
      return json(200, {
        ok: missingVariables.length === 0 && upstream.reachable,
        service: "UPSC Prelims Studio API",
        releaseVersion: "1.0.377",
        appsScriptConfigured: true,
        appsScriptReachable: upstream.reachable,
        appsScriptAuthenticated: upstream.authenticated,
        appsScriptHttpStatus: upstream.httpStatus,
        appsScriptService: upstream.service,
        appsScriptUrlSource: config.source,
        apiSecretConfigured: secret.length >= 32,
        geminiPrimaryConfigured: geminiAccounts.length >= 1,
        geminiBackupConfigured: geminiAccounts.length >= 2,
        geminiAdditionalKeyCount: Math.max(0, geminiAccounts.length - 2),
        geminiAccountCount: geminiAccounts.length,
        geminiAccountLabels: geminiAccounts.map(item => ({ slot: item.keySlot, label: item.accountLabel })),
        missingEnvironmentVariables: missingVariables
      });
    }
    if (event.httpMethod !== "POST") {
      return json(405, { error: "POST required." });
    }

    const body = JSON.parse(event.body || "{}");
    const args = Array.isArray(body.args) ? body.args : [];
    const action = requestedAction;

    // Public passkey login uses discoverable credentials. The credential identifies
    // its owner; the browser never chooses or submits a student account slot.
    if (action === "passkeyLoginOptions") {
      const ip = String(event.headers["x-nf-client-connection-ip"] || "unknown").trim();
      const rateKey = b64url(createHash("sha256").update("passkey-login:" + ip).digest()).slice(0,32);
      await appsScript("passkeyLoginRateLimit", [{ key: rateKey }], { id: "0", name: "", username: "", isAdmin: false });
      const ids = allowedIds();
      const directory = await appsScript("passkeyLoginDirectory", [], { id: "0", name: "", username: "", isAdmin: false });
      const credentials = (directory.credentials || []).filter(item => ids.includes(String(item.userId)) && item.credentialId && item.prfSalt);
      if (!credentials.length) throw new Error("No registered passkeys are available. Sign in with Telegram and register a PRF-enabled passkey first.");
      const challengeId = b64url(randomBytes(18));
      // Supply the complete approved credential allow-list. This keeps login
      // account-agnostic (no student selector) while giving the PRF
      // evalByCredential extension an explicit set of credential IDs to match.
      // The browser still lets the user choose a passkey, and the server derives
      // the student account only from the credential that actually responds.
      const options = await generateAuthenticationOptions({
        rpID: WEBAUTHN_RP_ID,
        userVerification: "required",
        allowCredentials: credentials.map(item => ({
          id: item.credentialId,
          transports: Array.isArray(item.transports) ? item.transports : []
        }))
      });
      await appsScript("saveAnonymousPasskeyChallenge", [{ purpose: "authentication", challengeId, challenge: options.challenge, expiresAt: Date.now() + 5 * 60 * 1000 }], { id: "0", name: "", username: "", isAdmin: false });
      return json(200, { ok: true, challengeId, options: { ...options, prfCredentials: credentials.map(item => ({ credentialId: item.credentialId, prfSalt: item.prfSalt })) } });
    }

    if (action === "passkeyLoginVerify") {
      const assertion = args[0]?.assertion;
      const challengeId = String(args[0]?.challengeId || "");
      if (!assertion || !/^[A-Za-z0-9_-]{16,64}$/.test(challengeId)) throw new Error("Invalid passkey login request.");
      const ip = String(event.headers["x-nf-client-connection-ip"] || "unknown").trim();
      const rateKey = b64url(createHash("sha256").update("passkey-login:" + ip).digest()).slice(0,32);
      const ids = allowedIds();
      // Stage 1: one Apps Script round trip performs rate limiting, credential
      // directory lookup and atomic one-time challenge consumption.
      const stageOneStartedAt = Date.now();
      const prepared = await appsScript("preparePasskeyLoginVerification", [{ key: rateKey, challengeId }], { id: "0", name: "", username: "", isAdmin: false });
      console.info(`[passkey-login] stage 1 completed in ${Date.now() - stageOneStartedAt}ms`);
      const item = (prepared.credentials || []).find(entry => ids.includes(String(entry.userId)) && entry.credentialId === assertion.id);
      if (!item) throw new Error("This passkey is not registered to an approved student account.");
      if (!prepared.challenge || Number(prepared.expiresAt) < Date.now()) throw new Error("Passkey login expired. Please try again.");
      const user = { id: String(item.userId), name: ids.indexOf(String(item.userId)) === 0 ? "Student 1" : "Student 2", username: "", isAdmin: String(item.userId) === adminId() };
      const expectedHandle = createHash("sha256").update("upsc-passkey-user:" + user.id).digest();
      const actualHandle = assertion.response?.userHandle ? Buffer.from(assertion.response.userHandle, "base64url") : null;
      if (!actualHandle || !actualHandle.equals(expectedHandle)) throw new Error("Passkey account identification failed. Use the passkey registered to this student.");
      const verification = await verifyAuthenticationResponse({ response: assertion, expectedChallenge: prepared.challenge, expectedOrigin: WEBAUTHN_ORIGIN, expectedRPID: WEBAUTHN_RP_ID, credential: credentialForWebAuthn(item), requireUserVerification: true });
      if (!verification.verified) throw new Error("Passkey verification failed.");
      // Stage 2: update the verified counter and fetch profile + encrypted key
      // wrapper in one Apps Script round trip. The wrapper remains encrypted;
      // the PRF-derived wrapping key never leaves this browser.
      const stageTwoStartedAt = Date.now();
      const finalized = await appsScript("finalizePasskeyLogin", [{
        credentialId: item.credentialId,
        counter: verification.authenticationInfo.newCounter
      }], user);
      console.info(`[passkey-login] stage 2 completed in ${Date.now() - stageTwoStartedAt}ms`);
      const profile = finalized.profile;
      if (!profile?.kdfSalt) throw new Error("The encrypted-record key derivation profile is unavailable.");
      const secret = new TextEncoder().encode(env("SESSION_SECRET"));
      if (secret.byteLength < 32) throw new Error("SESSION_SECRET must be at least 32 bytes.");
      const issuedAt = Math.floor(Date.now() / 1000);
      const expiresAt = issuedAt + 12 * 60 * 60;
      const sessionId = `${issuedAt}.${expiresAt}`;
      const token = await new SignJWT({ tgId: user.id, name: user.name, username: "", authMethod: "passkey" }).setProtectedHeader({ alg: "HS256" }).setIssuer("upsc-study-group").setAudience("upsc-study-group").setIssuedAt(issuedAt).setExpirationTime(expiresAt).sign(secret);
      const cookie = `study_session=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=43200`;
      return json(200, { ok: true, verified: true, auth: { id: user.id, name: user.name, username: "", student: user.name, isAdmin: user.isAdmin, allowedIds: ids, kdfSalt: profile.kdfSalt, sessionExpiresAt: expiresAt * 1000, sessionId }, prfSalt: item.prfSalt, keyWrap: finalized.wrap || null }, { "Set-Cookie": cookie });
    }

    if (action === "reportSiteOperationalEvent") {
      const item = args[0] || {};
      const ip = String(event.headers["x-nf-client-connection-ip"] || "unknown").trim();
      const kind = String(item.kind || "error");
      // Unauthenticated pages can report only generic client errors. Calendar
      // lifecycle messages remain authenticated so arbitrary callers cannot
      // forge sync progress or completion notifications.
      if (kind === "error") {
        if (!allowPublicOperationalAlert(ip)) return json(429, { ok: false, error: "Operational alert rate limit reached." });
        await persistMcqDiagnostic({ action: "client_runtime", status: "client_error", detail: `${safeMcqDiagnostic(item.stage, 100)} · ${safeMcqDiagnostic(item.title, 100)} · ${safeMcqDiagnostic(item.detail, 260)}` });
        await sendSiteOperationalAlert({ name: "Unauthenticated visitor" }, item);
        return json(200, { ok: true });
      }
      const user = await sessionUser(event);
      if (kind === "error") await persistMcqDiagnostic({ action: "authenticated_client", status: "client_error", detail: `${safeMcqDiagnostic(item.stage, 100)} · ${safeMcqDiagnostic(item.title, 100)} · ${safeMcqDiagnostic(item.detail, 260)}` });
      await sendSiteOperationalAlert(user, item);
      return json(200, { ok: true });
    }

    const user = await sessionUser(event);

    // Admin-only, read-only live credential diagnostic. One tiny request is sent
    // independently through each configured AI Studio key; no key is returned.
    if (action === "diagnoseGeminiAccounts") {
      const admin = await requireAdmin(event);
      const accounts = getGeminiApiKeyEntries();
      const model = String(process.env.GEMINI_MODEL || "gemini-3.8-flash").trim();
      const results = await Promise.all(accounts.map(async (account) => {
        const started = Date.now();
        try {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 25000);
          let response, payload;
          try {
            response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
              method: "POST",
              headers: { "Content-Type": "application/json", "x-goog-api-key": account.key },
              body: JSON.stringify({
                contents: [{ role: "user", parts: [{ text: "Reply with exactly OK." }] }],
                generationConfig: { temperature: 0, maxOutputTokens: 128 }
              }),
              signal: controller.signal
            });
            payload = await response.json().catch(error => { if (error?.name === "AbortError") throw error; return {}; });
          } finally {
            clearTimeout(timer);
          }
          const elapsedMs = Date.now() - started;
          if (!response.ok) {
            const providerMessage = String(payload?.error?.message || `Gemini HTTP ${response.status}`)
              .replace(/(?:AIza[0-9A-Za-z_-]{20,}|Bearer\\s+\\S+)/gi, "[REDACTED]")
              .slice(0, 220);
            let reason = "provider_error";
            if (response.status === 401 || response.status === 403) reason = "invalid_key_or_permission";
            else if (response.status === 429) reason = "quota_or_rate_limit";
            else if (response.status >= 500) reason = "provider_unavailable";
            return { slot: account.keySlot, label: account.accountLabel, ok: false, status: response.status, reason, detail: providerMessage, latencyMs: elapsedMs };
          }
          const text = (payload?.candidates?.[0]?.content?.parts || []).map(part => String(part.text || "")).join("").trim();
          if (!text) {
            const blockReason = String(payload?.promptFeedback?.blockReason || "").trim();
            const finishReason = String(payload?.candidates?.[0]?.finishReason || "").trim();
            const safetyRatings = Array.isArray(payload?.candidates?.[0]?.safetyRatings)
              ? payload.candidates[0].safetyRatings.filter(x => x?.blocked).map(x => String(x.category || "blocked")).join(", ") : "";
            const reason = blockReason || safetyRatings ? "prompt_blocked" : finishReason === "MAX_TOKENS" ? "output_truncated" : "empty_response";
            const detail = blockReason ? `Gemini blocked the diagnostic prompt (${blockReason}).`
              : safetyRatings ? `Gemini blocked the diagnostic response (${safetyRatings}).`
              : finishReason ? `Gemini returned no text (finish reason: ${finishReason}).`
              : "Gemini returned HTTP success without candidate text or a usable finish reason.";
            return { slot: account.keySlot, label: account.accountLabel, ok: false, status: response.status, reason, detail, latencyMs: elapsedMs };
          }
          return { slot: account.keySlot, label: account.accountLabel, ok: true, status: response.status, reason: "ready", detail: "Gemini accepted the credential and generated a test response.", latencyMs: elapsedMs };
        } catch (error) {
          const timedOut = error?.name === "AbortError" || error?.name === "TimeoutError";
          return { slot: account.keySlot, label: account.accountLabel, ok: false, status: 0, reason: timedOut ? "timeout" : "network_error", detail: timedOut ? "Gemini did not respond within 25 seconds." : String(error?.message || error).slice(0, 220), latencyMs: Date.now() - started };
        }
      }));
      // The diagnostic operation itself succeeded even when every credential is
      // invalid, over quota, or unreachable. Keep transport/action success separate
      // from the per-account health result so the browser can display every failure.
      return json(200, {
        ok: true,
        diagnosticPassed: accounts.length > 0 && results.some(item => item.ok),
        model,
        configuredAccounts: accounts.length,
        healthyAccounts: results.filter(item => item.ok).length,
        failedAccounts: results.filter(item => !item.ok).length,
        checkedAt: new Date().toISOString(),
        results
      });
    }

    if (action === "auditCsePrelimsStoredContent") {
      const admin = await requireAdmin(event);
      return json(200, await appsScript("auditCsePrelimsStoredContent", [], admin));
    }

    if (action === "getDailyCsatConceptBatch" || action === "generateDailyCsatSet") {
      const request=args[0]||{},date=String(request.date||currentIndiaIsoDate()),revisionDate=currentIndiaIsoDate();
      const requestedDay=Number(request.day)||0;
      if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||(requestedDay&&(!Number.isInteger(requestedDay)||requestedDay<1||requestedDay>108)))throw new Error("A valid India date and optional planner day are required for CSAT practice.");
      const planner=await appsScript("getTelegramDailyPlan",[date],user),plan=planner?.item||null,day=Number(plan?.day);
      const hasPlan=!!(plan&&Number.isInteger(day)&&day>=1&&day<=108&&String(plan.date||date)===date&&String(plan.subject||"").trim()&&String(plan.focus||"").trim());
      if(requestedDay&&(!hasPlan||day!==requestedDay))throw new Error("The selected planner date no longer matches the published plan. Refresh and retry.");
      const isCsatDay=hasPlan&&csatBankMode(plan)==="full";
      const deliveryCount=isCsatDay?15:10;
      const context={date,day:hasPlan?day:0,revisionDate,subject:hasPlan?String(plan.subject):"Daily CSAT practice",focus:hasPlan?String(plan.focus):"UPSC CSAT comprehension, logical reasoning, quantitative aptitude and decision making",phase:hasPlan?String(plan.phase||""):"",requestId:String(request.requestId||""),bankMode:"full",deliveryCount};
      const batch=await appsScript("readDailyCsatBatch",[context],user);
      if(!batch||batch.ok!==true)throw new Error("Could not check the shared CSAT question bank.");
      if(batch.ready!==true)return json(200,{ok:true,ready:false,date,day:context.day,miniMode:false,bankMode:"full",deliveryCount,bankCount:Number(batch.bankCount)||0,total:40,message:batch.message||"The shared 40-question CSAT bank is being prepared. Student retrieval never calls Gemini."});
      const challenge=batch.challenge||{};
      return json(200,{ok:true,ready:true,date,day:context.day,plannerDay:context.day||null,conceptTitle:challenge.conceptTitle,currentAffairsConcept:challenge.currentAffairsConcept,passages:challenge.passages,questions:challenge.questions,sources:challenge.sources,sourceLabel:"UPSC CSAT PYQ-style practice · AI-generated, not verbatim official PYQs · PIB-grounded current-affairs context",subject:context.subject,focus:context.focus,bankId:batch.bankId,setNumber:batch.setNumber,cycleSetNumber:batch.cycleSetNumber,cycleNumber:batch.cycleNumber,completed:batch.completed,remaining:batch.remaining,total:40,deliveryCount:challenge.questions.length,completed:Number(batch.completed)||0,remaining:Number(batch.remaining)||0,miniMode:false,compactMode:batch.compactMode===true,total:Number(batch.total)||40});
    }

    if (action === "getDailyCurrentAffairsBatch") {
      const request=args[0]||{},date=String(request.date||currentIndiaIsoDate());
      if(!/^\d{4}-\d{2}-\d{2}$/.test(date))throw new Error("A valid India date is required for Current Affairs practice.");
      const planner=await appsScript("getTelegramDailyPlan",[date],user),plan=planner?.item||null,day=Number(plan?.day);
      const hasPlan=!!(plan&&Number.isInteger(day)&&day>=1&&day<=108&&String(plan.date||date)===date&&String(plan.subject||"").trim()&&String(plan.focus||"").trim());
      const count=hasPlan?5:15;
      const batch=await appsScript("readDailyCurrentAffairsBatch",[{date,count,requestId:String(request.requestId||"")}],user);
      if(!batch||batch.ok!==true)throw new Error("Could not check the imported Current Affairs question bank.");
      return json(200,{...batch,date,day:hasPlan?day:null,deliveryCount:count,dayType:hasPlan?"planner-date":"no-planner"});
    }


    if (action === "publishCurrentAffairsQuestionBank") {
      const admin = await requireAdmin(event);
      const payload = args[0] || {};
      if (!Array.isArray(payload.questions) || payload.questions.length < 40 || payload.questions.length > 1000) throw new Error("Current Affairs question bank must contain 40–1,000 questions. The active bank will remain unchanged.");
      return json(200, await appsScript("publishCurrentAffairsQuestionBank", [payload], admin));
    }
    if (action === "deleteCurrentAffairsQuestionBank") {
      const admin = await requireAdmin(event);
      return json(200, await appsScript("deleteCurrentAffairsQuestionBank", [], admin));
    }

    if (action === "getAdminOperationsOverview") {
      const admin = await requireAdmin(event);
      return json(200, await appsScript("getAdminOperationsOverview", [], admin));
    }
    if (action === "getPyqRepositoryStatus") return json(200, await appsScript("getPyqRepositoryStatus", [], user));
    if (action === "syncPyqDriveRepository") {
      if (!user.isAdmin) throw new Error("Administrator access only.");
      return json(200, await appsScript("syncPyqDriveRepository", [args[0] || {}], user));
    }
    if (action === "diagnoseDailyGsBank") {
      const admin = await requireAdmin(event);
      const payload=args[0]||{};
      if(!/^\d{4}-\d{2}-\d{2}$/.test(String(payload.date||""))||!Number.isInteger(Number(payload.day))||Number(payload.day)<1||Number(payload.day)>108)throw new Error("A valid planner date and day (1–108) are required.");
      return json(200,await appsScript("diagnoseDailyGsBank",[payload],admin));
    }
    if (action === "importManualGeminiGsBank") {
      const admin = await requireAdmin(event);
      const payload = args[0] || {};
      if (!payload.context || !Array.isArray(payload.questions) || payload.questions.length !== 40) {
        throw new Error("Daily GS import requires a planner context and exactly 40 questions.");
      }
      return json(200, await appsScript("importManualGeminiGsBank", [payload.context, payload.questions, payload.title || "Daily GS Practice", payload.sourceFile || "JSON import"], admin));
    }
    if (action === "previewManualGeminiGsExcelBank") {
      await requireAdmin(event);
      const payload=args[0]||{};const encoded=String(payload.workbookBase64||"");
      if(!encoded||encoded.length>12*1024*1024)throw new Error("A valid Excel workbook under 8 MB is required.");
      const bytes=Buffer.from(encoded,"base64");const book=XLSX.read(bytes,{type:"buffer",cellDates:true});
      const sheet=book.Sheets["GS Question Bank"];if(!sheet)throw new Error('Workbook must contain a worksheet named "GS Question Bank".');
      const rows=XLSX.utils.sheet_to_json(sheet,{defval:"",raw:false});
      const headers=Object.keys(rows[0]||{});const expected=["PoolKey","QuestionIndex","QuestionJson","CreatedAt"];
      if(expected.some((h,i)=>headers[i]!==h)||headers.length!==4)throw new Error("GS Question Bank must contain exactly these columns in order: PoolKey, QuestionIndex, QuestionJson, CreatedAt.");
      if(rows.length!==40)throw new Error("GS Question Bank must contain exactly 40 data rows.");
      const questions=rows.map((r,i)=>{if(String(r.PoolKey||"").trim()&&rows.some(x=>String(x.PoolKey||"").trim()!==String(r.PoolKey).trim()))throw new Error("PoolKey must be consistent across rows, or blank for backend population.");if(String(r.CreatedAt||"").trim()&&rows.some(x=>String(x.CreatedAt||"").trim()!==String(r.CreatedAt).trim()))throw new Error("CreatedAt must be consistent across rows, or blank for backend population.");if(String(r.PoolKey||"").trim()||String(r.CreatedAt||"").trim()){};let q;try{q=JSON.parse(String(r.QuestionJson||""));}catch(_){throw new Error("QuestionJson row "+(i+2)+" is not valid JSON.");}return q;});
      const required=["stem","options","correctIndex","concept","conceptTag","syllabusArea","difficulty","upscCategory","explanation","distractorMisconceptions"],counts={"HARD":0,"EASY":0,"UPSC PYQ EASY":0,"UPSC PYQ HARD":0,"UPSC 2027 EXPECTED LEVEL":0},seen=new Set();
      questions.forEach((q,i)=>{if(!q||typeof q!=="object"||Array.isArray(q))throw new Error("QuestionJson row "+(i+2)+" must be an object.");const keys=Object.keys(q);if(keys.length!==10||required.some(k=>!Object.hasOwn(q,k))||keys.some(k=>!required.includes(k)))throw new Error("Question "+(i+1)+" must contain exactly the ten required properties.");if(typeof q.stem!=="string"||!q.stem.trim()||!Array.isArray(q.options)||q.options.length!==4||q.options.some(x=>typeof x!=="string"||!x.trim())||new Set(q.options.map(x=>x.trim().toLowerCase())).size!==4||!Number.isInteger(q.correctIndex)||q.correctIndex<0||q.correctIndex>3||!Array.isArray(q.distractorMisconceptions)||q.distractorMisconceptions.length!==4||q.distractorMisconceptions.some(x=>typeof x!=="string"||!x.trim()))throw new Error("Question "+(i+1)+" has invalid stem, options, answer index or misconception entries.");for(const k of ["concept","conceptTag","syllabusArea","difficulty","explanation"])if(typeof q[k]!=="string"||!q[k].trim())throw new Error("Question "+(i+1)+" has an empty "+k+" field.");if(!Object.hasOwn(counts,q.upscCategory))throw new Error("Question "+(i+1)+" has an unsupported upscCategory.");counts[q.upscCategory]++;const fp=q.stem.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim().replace(/\s+/g," ");if(seen.has(fp))throw new Error("Duplicate question stem at question "+(i+1)+".");seen.add(fp);});
      Object.entries(counts).forEach(([k,n])=>{if(n!==8)throw new Error(k+" must contain exactly 8 questions; found "+n+".");});
      return json(200,{ok:true,questions,title:"Daily GS Practice",categoryCounts:counts,date:""});
    }
    if (action === "importManualGeminiCsatBank") {
      const admin = await requireAdmin(event);
      const payload = args[0] || {};
      if (!payload.context || !payload.challenge || !Array.isArray(payload.challenge.passages) || !Array.isArray(payload.challenge.questions)) {
        throw new Error("CSAT import requires context, passages and questions.");
      }
      return json(200, await appsScript("importManualGeminiCsatBank", [payload.context, payload.challenge], admin));
    }
    if (action === "importPyqJsonBank") {
      const admin = await requireAdmin(event);
      const payload = args[0] || {};
      if (!payload.exam_metadata || !Array.isArray(payload.questions) || payload.questions.length < 1 || payload.questions.length > 1000) {
        throw new Error("PYQ JSON must contain exam_metadata and 1–1,000 questions.");
      }
      return json(200, await appsScript("importPyqJsonBank", [payload], admin));
    }
    if (action === "createPyqMock") return json(200, await appsScript("createPyqMock", [args[0] || {}], user));
    if (action === "startPyqMock") return json(200, await appsScript("startPyqMock", [args[0] || {}], user));
    if (action === "submitPyqMock") return json(200, await appsScript("submitPyqMock", [args[0] || {}], user));
    if (action === "getPyqMockHistory") return json(200, await appsScript("getPyqMockHistory", [], user));

    if (action === "resetDailyMcqProgress") {
      const admin = await requireAdmin(event);
      const request = args[0] || {};
      const studentId = String(request.studentId || "").trim();
      const date = String(request.date || "").trim();
      const day = Number(request.day);
      if (!/^\d+$/.test(studentId)) throw new Error("Enter a valid numeric Telegram student ID.");
      if (!isRealIsoDateApi_(date) || !Number.isInteger(day) || day < 1 || day > 108) throw new Error("A valid planner date and day (1–108) are required.");
      return json(200, await appsScript("resetDailyMcqProgress", [{ studentId, date, day }], admin));
    }

    if (action === "getGeminiMcqLogs") {
      return json(200, await appsScript("getGeminiMcqLogs", [Math.min(200, Math.max(1, Number(args[0]) || 100))], user));
    }
    if (action === "getGeminiApiDailyUsage") {
      const requestedDate = String(args[0] || indiaDateApi_());
      return json(200, await appsScript("getGeminiApiDailyUsage", [requestedDate], user));
    }
    if (action === "getSystemIssueLogs") {
      const admin = await requireAdmin(event);
      return json(200, await appsScript("getSystemIssueLogs", [Math.min(300, Math.max(1, Number(args[0]) || 100))], admin));
    }

    if (action === "getDailyConceptMcqQuota") {
      return json(200, await appsScript("getGeminiMcqQuota", [], user));
    }

    if (action === "getDailyConceptMcqBatch") {
      // Daily Concept MCQ is deliberately independent from the CSAT workspace.
      // It loads imported Current Affairs plus planner-subject GS only.
      // CSAT retrieval and Gemini bank readiness are owned by the CSAT workspace.
      const request=args[0]||{},date=String(request.date||currentIndiaIsoDate());
      if(!/^\d{4}-\d{2}-\d{2}$/.test(date))throw new Error("A valid India date is required for daily MCQs.");
      const plannerResult=await appsScript("getTelegramDailyPlan",[date],user),plan=plannerResult?.item||null,day=Number(plan?.day);
      const hasPlan=!!(plan&&Number.isInteger(day)&&day>=1&&day<=108&&String(plan.date||date)===date&&String(plan.subject||"").trim()&&String(plan.focus||"").trim());
      // Daily Concept MCQ combines the planner-subject GS bank with the imported
      // Current Affairs bank. On GS planner days the daily paper is exactly
      // 10 GS + 5 Current Affairs. CSAT-only planner days retain 5 CA questions;
      // dates without a planner entry retain the 15-question CA-only fallback.
      // The dedicated CSAT workspace remains completely independent.
      const hasPlannerGs=hasPlan&&csatBankMode(plan)!=="full",caCount=hasPlan?5:15;
      const requestId=String(request.requestId||"");
      // CA has its own count-scoped idempotency key. Older releases used the
      // shared GS requestId; changing from a 15-question CA-only claim to a
      // 5-question planner-day claim could therefore collide with that older
      // claim and make the CA half unavailable while GS still rendered.
      const caRequestId=String(request.caRequestId||`${requestId}_ca_${caCount}`).slice(0,120);
      // Student delivery did not trigger generation; it only reads already-published banks.
      const ca=caCount>0?await appsScript("readDailyCurrentAffairsBatch",[{date,count:caCount,requestId:caRequestId}],user):{ok:true,ready:true,questions:[],count:0,bankId:"",message:"Current Affairs is separate from planner-day Gemini MCQs."};
      if(!ca||ca.ok!==true)throw new Error("Could not check the imported Current Affairs question bank.");
      let gs=null;
      if(hasPlannerGs){
        const context={day,date,revisionDate:currentIndiaIsoDate(),phase:String(plan.phase||""),subject:String(plan.subject),focus:String(plan.focus),count:10,requestId};
        gs=await appsScript("readDailyMcqBatch",[context],user);
        if(!gs||gs.ok!==true)throw new Error("Could not check the planner-subject GS question bank.");
      }
      const gsReady=!hasPlannerGs||gs?.ready===true;
      const caReady=ca.ready===true&&Array.isArray(ca.questions)&&ca.questions.length===caCount;
      return json(200,{
        ok:true,ready:caReady&&gsReady,date,day:hasPlan?day:null,dayType:!hasPlan?"no-planner":hasPlannerGs?"planner-gs":"planner-no-gs",
        planner:hasPlan?{day,subject:String(plan.subject),focus:String(plan.focus),phase:String(plan.phase||"")}:null,
        currentAffairs:{ready:caReady,questions:caReady?ca.questions:[],count:caReady?ca.questions.length:0,required:caCount,bankId:String(ca.bankId||""),requestId:caRequestId,message:ca.message||""},
        gs:{ready:!hasPlannerGs?true:gs?.ready===true,questions:Array.isArray(gs?.questions)?gs.questions:[],count:Array.isArray(gs?.questions)?gs.questions.length:0,required:hasPlannerGs?10:0,bankId:String(gs?.bankId||""),remaining:Number(gs?.remaining)||0,message:gs?.message||""},
        message:!caReady?(ca.message||"The imported Current Affairs batch is unavailable."):(!gsReady?(gs?.message||"The planner-subject GS bank is still being prepared."):"Daily Concept MCQ banks checked. CSAT practice is separate.")
      });
    }

    if (action === "getDailyPlannerGsBatch") {
      const request=args[0]||{},date=String(request.date||currentIndiaIsoDate());
      const planner=await appsScript("getTelegramDailyPlan",[date],user),plan=planner?.item||null,day=Number(plan?.day);
      if(!plan||!Number.isInteger(day)||day<1||day>108||String(plan.date||date)!==date||!String(plan.subject||"").trim()||!String(plan.focus||"").trim()||csatBankMode(plan)==="full")throw new Error("A matching non-CSAT planner day is required for planner-subject GS questions.");
      const context={day,date,revisionDate:currentIndiaIsoDate(),phase:String(plan.phase||""),subject:String(plan.subject),focus:String(plan.focus),count:10,requestId:String(request.requestId||"")};
      const batch=await appsScript("readDailyMcqBatch",[context],user);
      if(!batch||batch.ok!==true)throw new Error("Could not check the planner-subject GS bank.");
      if (batch.exhausted === true){const completed = Math.max(0, Math.min(40, Number(batch.completed) || 0));return json(200,{ok:true,ready:false,exhausted:true,completed,remaining:Math.max(0,40-completed),total:40,date,day,subject:context.subject,focus:context.focus});}
      return json(200,{...batch,date,day,subject:context.subject,focus:context.focus,bankId:String(batch.bankId||''),setCategoryCounts:batch.setCategoryCounts,distributionLabel:"2 Hard · 2 Easy · 2 UPSC PYQ-style Easy · 2 UPSC PYQ-style Hard · 2 UPSC 2027 Expected Level"});
    }

    if (action === "googleCalendarStatus") return json(200, await googleCalendarStatus_(user));
    if (action === "googleCalendarSetEmail") return json(200, await googleCalendarSetEmail_(user,args));
    if (action === "googleCalendarSync") return json(200, await googleCalendarSync_(user,args));
    if (action === "googleCalendarClearSchedule") return json(200, await googleCalendarClearSchedule_(user));
    if (action === "googleCalendarFinalizeSync") return json(200, await googleCalendarFinalizeSync_(user,args));
    if (action === "googleCalendarFinalizeSyncStep") return json(200, await googleCalendarFinalizeSyncStep_(user,args));
    if (action === "googleCalendarAbortSync") return json(200, await googleCalendarAbortSync_(user,args));
    if (action === "googleCalendarSyncLockStatus") return json(200, await googleCalendarSyncLockStatus_(user));
    if (action === "googleCalendarStopAllSyncLocks") return json(200, await googleCalendarStopAllSyncLocks_(user));
    if (action === "googleCalendarDiagnostics") {
      if (!user.isAdmin) throw new Error("Administrator access only.");
      const resolved = getAppsScriptConfig();
      const configured = {
        appsScriptUrlPresent: true,
        appsScriptUrlSource: resolved.source,
        appsScriptSecretPresent: !!process.env.NETLIFY_API_SECRET,
        appsScriptSecretLengthValid: !!process.env.NETLIFY_API_SECRET && process.env.NETLIFY_API_SECRET.trim().length >= 32
      };
      const [upstream, diagnostic] = await Promise.all([
        appsScriptPing(),
        appsScript("googleCalendarDiagnostics", [], user)
      ]);
      return json(200, {
        ok: true,
        diagnostic: "Apps Script endpoint and read-only calendar diagnostics completed.",
        configuration: configured,
        upstream,
        statusResponseReceived: true,
        calendarDiagnostics: diagnostic,
        requestDiagnostic: diagnostic.requestDiagnostic || null
      });
    }

    if (action === "listPasskeys") {
      return json(200, await appsScript("listPasskeys", [], user));
    }

    if (action === "savePasskeyKeyWrap") {
      const item = args[0] || {};
      if (!/^[A-Za-z0-9_-]{20,1024}$/.test(String(item.credentialId || ""))) throw new Error("Invalid passkey credential ID.");
      return json(200, await appsScript("savePasskeyKeyWrap", [{ credentialId: String(item.credentialId), version: Number(item.version), iv: String(item.iv || ""), wrappedKey: String(item.wrappedKey || "") }], user));
    }

    if (action === "getPasskeyKeyWrap") {
      const item = args[0] || {};
      if (!/^[A-Za-z0-9_-]{20,1024}$/.test(String(item.credentialId || ""))) throw new Error("Invalid passkey credential ID.");
      return json(200, await appsScript("getPasskeyKeyWrap", [{ credentialId: String(item.credentialId) }], user));
    }

    if (action === "createPasskeyRecoveryRequest") {
      const token = String(args[0]?.token || "");
      if (!/^[A-Za-z0-9_-]{32,128}$/.test(token)) throw new Error("Invalid recovery token.");
      return json(200, await appsScript("createPasskeyRecoveryRequest", [{ token }], user));
    }
    if (action === "getPasskeyRecoveryStatus") {
      const token = String(args[0]?.token || "");
      if (!/^[A-Za-z0-9_-]{32,128}$/.test(token)) throw new Error("Invalid recovery token.");
      return json(200, await appsScript("getPasskeyRecoveryStatus", [{ token }], user));
    }
    if (action === "listPasskeyRecoveryRequests") {
      if (!user.isAdmin) throw new Error("Administrator access only.");
      return json(200, await appsScript("listPasskeyRecoveryRequests", [], user));
    }
    if (action === "inspectPasskeyRecoveryRequest") {
      if (!user.isAdmin) throw new Error("Administrator access only.");
      const token = String(args[0]?.token || "");
      if (!/^[A-Za-z0-9_-]{32,128}$/.test(token)) throw new Error("Invalid QR recovery token.");
      return json(200, await appsScript("inspectPasskeyRecoveryRequest", [{ token }], user));
    }
    if (action === "approvePasskeyRecoveryRequest") {
      if (!user.isAdmin) throw new Error("Administrator access only.");
      const token = String(args[0]?.token || "");
      if (!/^[A-Za-z0-9_-]{32,128}$/.test(token)) throw new Error("Invalid recovery token.");
      return json(200, await appsScript("approvePasskeyRecoveryRequest", [{ token }], user));
    }
    if (action === "revokePasskey") {
      const credentialId = String(args[0]?.credentialId || "");
      if (!/^[A-Za-z0-9_-]{20,1024}$/.test(credentialId)) throw new Error("Invalid credential ID.");
      return json(200, await appsScript("revokePasskey", [{ credentialId }], user));
    }

    if (action === "passkeyRegistrationOptions") {
      return json(200, await passkeyRegistrationOptions(user, args));
    }

    if (action === "passkeyRegistrationVerify") {
      return json(200, await verifyPasskeyRegistration(user, args[0]?.credential || args[0], args[0]?.challengeId));
    }

    if (action === "passkeyAuthenticationOptions") {
      return json(200, await passkeyAuthenticationOptions(user));
    }

    if (action === "passkeyAuthenticationVerify") {
      return json(200, await verifyPasskeyAuthentication(user, args[0]?.assertion || args[0], args[0]?.challengeId));
    }

    if (action === "studyTimer") {
      const request = args[0] || {};
      const mode = String(request.mode || "individual");
      const timerAction = String(request.action || "state");

      // Apps Script returns transition metadata from inside the same ScriptLock
      // that mutates the timer. This avoids read-before-write races between students.
      const result = await appsScript("studyTimer", args, user);
      const transition = result.transition || {};
      const timerLabel = mode === "shared"
        ? "Shared group timer (for both students)"
        : "Individual study timer";
      const nowIST = new Intl.DateTimeFormat("en-IN", {
        timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short"
      }).format(new Date());

      let announcement = "";
      let warningText = "";
      if (timerAction === "start" && transition.changed === true && result.timer && result.timer.status === "running") {
        const profile = await appsScript("getTelegramProfile", [], user);
        const student = String(profile.displayName || user.name || user.username || "A student").trim();
        announcement = `⏱️ Study timer started
Started by: ${student}
Timer: ${timerLabel}
Started: ${nowIST} IST`;
        warningText = "Timer started, but the Telegram group announcement could not be sent.";
      } else if (timerAction === "stop" && transition.changed === true && result.timer && result.timer.status === "idle") {
        const profile = await appsScript("getTelegramProfile", [], user);
        const student = String(profile.displayName || user.name || user.username || "A student").trim();
        const elapsedSeconds = Math.floor(Math.max(0, Number(transition.previousElapsedMs || 0)) / 1000);
        const elapsed = [Math.floor(elapsedSeconds / 3600), Math.floor((elapsedSeconds % 3600) / 60), elapsedSeconds % 60]
          .map(value => String(value).padStart(2, "0")).join(":");
        announcement = `⏹️ Study timer ended
Ended by: ${student}
Timer: ${timerLabel}
Duration: ${elapsed}
Ended: ${nowIST} IST`;
        warningText = "Timer ended, but the Telegram group announcement could not be sent.";
      }

      if (announcement) {
        try {
          await telegramTimerSend(announcement);
          result.telegramAnnouncementSent = true;
        } catch (notificationError) {
          // Timer state changes remain successful even if Telegram is temporarily unavailable.
          console.error("[study-timer] group announcement failed:", notificationError.message || "Unknown error");
          result.telegramAnnouncementSent = false;
          result.telegramAnnouncementWarning = warningText;
        }
      }
      return json(200, result);
    }

    if (action === "storageDiagnostics") {
      const admin = await requireAdmin(event);
      const result = await appsScript("storageDiagnostics", [], admin);
      return json(200, result);
    }

    if (action === "repairSentNotificationsHeader") {
      const admin = await requireAdmin(event);
      const result = await appsScript("repairSentNotificationsHeader", [], admin);
      return json(result?.ok ? 200 : 400, result);
    }

    if (action === "authenticate") {
      const result = await appsScript("authenticate", [], user);

      return json(200, {
        ok: true,
        id: user.id,
        name: user.name,
        username: user.username,
        student: allowedIds().indexOf(user.id) === 0
          ? "Student 1"
          : "Student 2",
        isAdmin: user.isAdmin,
        allowedIds: allowedIds(),
        kdfSalt: result.kdfSalt,
        sessionExpiresAt: user.sessionExpiresAt,
        sessionId: user.sessionId
      });
    }

    if (action === "saveWeeklyReportSnapshot") {
      const snapshot = args[0] || {};
      const result = await appsScript("saveWeeklyReportSnapshot", [snapshot], user);
      return json(200, result);
    }

    if (action === "getWeeklyReports") {
      const result = await appsScript("getWeeklyReports", args, user);
      return json(200, result);
    }

    if (action === "getWeeklyTimerSummary") {
      const result = await appsScript("getWeeklyTimerSummary", args, user);
      return json(200, result);
    }

    if (action === "getTimerHistory") {
      const result = await appsScript("getTimerHistory", args, user);
      return json(200, result);
    }

    if (action === "listRecords") {
      const result = await appsScript("listRecords", [], user);
      if (!Array.isArray(result.records)) {
        throw new Error("Apps Script listRecords response is missing its records array. The request was stopped rather than treating this as an empty spreadsheet.");
      }
      return json(200, {
        ok: true,
        currentEmail: user.id,
        records: result.records
      });
    }

    if (action === "saveRecord") {
      validateRecord(args[0]);

      const result = await appsScript("saveRecord", args, user);
      return json(200, result);
    }

    if (action === "publishGroupStats") {
      validateRecord({ ...(args[0] || {}), recordType: "groupstats" });
      const result = await appsScript("publishGroupStats", args, user);
      return json(200, result);
    }

    if (action === "updateRecord" || action === "deleteRecord") {
      if (action === "updateRecord") {
        validateRecord(args[1]);
      }

      const result = await appsScript(action, args, user);
      return json(200, result);
    }

    if (action === "getTelegramProfile" || action === "saveTelegramProfile" || action === "saveTelegramProfilePhoto") {
      if (action === "saveTelegramProfile") {
        const name = String(args[0] || "").trim().replace(/\s+/g, " ");
        if (name.length < 2 || name.length > 60) throw new Error("Display name must contain 2 to 60 characters.");
      }
      if (action === "saveTelegramProfilePhoto") {
        const photo = String(args[0] || "");
        if (photo && (photo.length > 42000 || !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(photo))) throw new Error("Profile photo must be a compressed JPEG smaller than 30 KB.");
      }
      return json(200, await appsScript(action, args, user));
    }

    if (action === "getTelegramDailyPlan") {
      const date = String(args[0] || "");
      if (!isRealIsoDateApi_(date)) throw new Error("A valid daily-plan date is required.");
      return json(200, await appsScript("getTelegramDailyPlan", [date], user));
    }
    if (action === "getTelegramDailyMcqStatus" || action === "setTelegramDailyMcqCompletion") {
      const date = String(args[0] || "");
      if (!isRealIsoDateApi_(date)) throw new Error("A valid Daily MCQ date is required.");
      // Completion is keyed to the selected planner date, not the wall-clock date.
      // This allows students to finish yesterday's bank without corrupting today's record.
      return json(200, await appsScript(action, [date], user));
    }
    if (action === "getTelegramChecklist" || action === "getTelegramChecklistHistory" || action === "toggleTelegramChecklist" || action === "setTelegramChecklist") {
      return json(200, await appsScript(action, args, user));
    }
    if (action === "getTelegramGroupChecklistSummary") {
      const date = String(args[0] || "");
      if (!isRealIsoDateApi_(date) || date !== indiaDateApi_()) throw new Error("Partner progress is available only for today's checklist.");
      const ids = allowedIds();
      const students = await Promise.all(ids.map(async (id) => {
        const studentUser = { id, name: id === user.id ? user.name : "", username: "", isAdmin: id === adminId() };
        const [profile, saved, mcq] = await Promise.all([
          appsScript("getTelegramProfile", [], studentUser),
          appsScript("getTelegramChecklist", [date], studentUser),
          appsScript("getTelegramDailyMcqStatus", [date], studentUser)
        ]);
        const name = String(profile.displayName || (id === user.id ? user.name : "Study partner") || "Study partner").slice(0, 60);
        return { id, name, completed: Array.isArray(saved.completed) ? saved.completed.map(String) : [], dailyMcqCompleted: mcq.completed === true };
      }));
      return json(200, { ok: true, date, students });
    }

    if (action === "saveTelegramDailyPlan") {
      const admin = await requireAdmin(event);
      const rows = Array.isArray(args[0]) ? args[0] : [];
      if (rows.length < 1 || rows.length > 366) throw new Error("Telegram checklist plan must contain between 1 and 366 rows.");
      const result = await appsScript("saveTelegramDailyPlan", [rows], admin);
      return json(200, result);
    }

    if (action === "getPreviousChecklistAccessCodeStatus" || action === "savePreviousChecklistAccessCode" || action === "clearPreviousChecklistAccessCode") {
      const admin = await requireAdmin(event);
      return json(200, await appsScript(action, args, admin));
    }
    if (action === "setPreviousDayChecklist") {
      return json(200, await appsScript(action, args, user));
    }

    if (action === "getAdminSettings") {
      const admin = await requireAdmin(event);
      const result = await appsScript("getAdminSettings", [], admin);

      return json(200, {
        ...result,
        telegramConfigured: !!process.env.TELEGRAM_NOTIFY_BOT_TOKEN,
        recipientsConfigured: !!process.env.TELEGRAM_GROUP_CHAT_ID
      });
    }

    if (action === "saveAdminSettings") {
      const admin = await requireAdmin(event);
      const clean = validateSchedule(args[0]);

      const result = await appsScript(
        "saveAdminSettings",
        [clean],
        admin
      );

      return json(200, result);
    }

    if (action === "adminSpreadsheetCleanupPreview" || action === "adminSpreadsheetCleanupRun") {
      const admin = await requireAdmin(event);
      return json(200, await appsScript(action, args, admin));
    }

    if (action === "sendTelegramTest") {
      await requireAdmin(event);

      await telegramSend(
        "UPSC CSE Study Group: notification bot test successful."
      );

      return json(200, { ok: true });
    }

    return json(404, { error: "Unknown action." });

  } catch (error) {
    const requestId = randomBytes(8).toString("hex");
    if (requestedAction && (MCQ_DIAGNOSTIC_ACTIONS.has(requestedAction) || /Mcq|Csat|CurrentAffairs/i.test(requestedAction))) {
      await persistMcqDiagnostic({ action: requestedAction, status: "api_failure", detail: `Request ${requestId}: ${safeMcqDiagnostic(error?.message || error, 360)}`, httpStatus: error?.status || "", durationMs: Date.now() - requestStartedAt });
    }
    console.error(`[api] request ${requestId} failed:`, String(error?.message || error));
    try {
      await appsScript("appendSystemIssueLog", [{severity:/5\d\d|timeout|aborted|network/i.test(String(error?.message||""))?"ERROR":"WARNING",source:"Netlify API",stage:"Server/API request",action:requestedAction||"unknown",status:"failed",httpStatus:error?.status||"",requestId,message:String(error?.message||"Request failed.").slice(0,700)}], {id:"SYSTEM",name:"System logger",isAdmin:false});
    } catch (issueLogError) { console.warn("[api] central issue logging unavailable:", String(issueLogError?.message||"").slice(0,160)); }
    if (requestedAction === "passkeyLoginOptions" || requestedAction === "passkeyLoginVerify") {
      try { await telegramLoginBotSend(`🚨 UPSC STUDY WEBSITE · Passkey login failed\nStage: ${requestedAction}\n${cleanAlertText(error?.message || "Login request failed.", 900)}\nRequest: ${requestId}`); }
      catch (alertError) { console.error("Login Bot passkey-failure alert failed:", alertError?.message || "Unknown error"); }
    } else if (
      requestedAction &&
      !["authenticate","reportSiteOperationalEvent","getDailyConceptMcqBatch","generateDailyConceptMcqBatch","getDailyConceptMcqQuota"].includes(requestedAction) &&
      !/please sign in with telegram|administrator access only|not authorized|session expired|unauthorized/i.test(String(error?.message || ""))
    ) {
      try { await telegramLoginBotSend(`🚨 UPSC STUDY WEBSITE · Server/API error\nAction: ${cleanAlertText(requestedAction, 100)}\n${cleanAlertText(error?.message || "Request failed.", 900)}\nRequest: ${requestId}`); }
      catch (alertError) { console.error("Login Bot API-error alert failed:", alertError?.message || "Unknown error"); }
    }
    const errorMessage = String(error?.message || "Request failed.");
    const upstreamTimeout = /Apps Script network.*(?:timed out|timeout|aborted)|AbortError|TimeoutError/i.test(errorMessage);
    return json(upstreamTimeout ? 503 : 400, {
      ok: false,
      requestId,
      error: errorMessage,
      ...(upstreamTimeout ? { retryable: true, upstream: "apps_script" } : {})
    }, upstreamTimeout ? { "Retry-After": "5" } : {});
  }
}

export default adapt(handler);
