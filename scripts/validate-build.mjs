import { readdir, readFile, writeFile, unlink } from "node:fs/promises";
import { join, relative } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const failures = [];
const geminiKeys = await readFile(join(root, "netlify/functions/_gemini-api-keys.mjs"), "utf8");
if (!geminiKeys.includes("getGeminiApiKeyEntries") || !geminiKeys.includes("GEMINI_API_ACCOUNT_LABELS")) failures.push("Gemini independent AI Studio account metadata support is missing.");
if (!geminiKeys.includes("independent AI Studio account(s)") || !geminiKeys.includes("sharedDeadline")) failures.push("Gemini account-level failover or shared generation deadline is missing.");
const apiSourceForGeminiHealth = await readFile(join(root, "netlify/functions/api.mjs"), "utf8");
if (!apiSourceForGeminiHealth.includes("geminiAccountCount") || !apiSourceForGeminiHealth.includes("geminiAccountLabels")) failures.push("Admin health diagnostics must report configured Gemini account slots without exposing keys.");

const checked = [];
const requiredEnv = [
  "ADMIN_TELEGRAM_ID", "ALLOWED_TELEGRAM_IDS", "APPS_SCRIPT_URL", "NETLIFY_API_SECRET",
  "SESSION_SECRET", "TELEGRAM_GROUP_CHAT_ID", "TELEGRAM_DIAGNOSTIC_CHAT_ID", "TELEGRAM_LOGIN_BOT_TOKEN", "TELEGRAM_NOTIFY_BOT_TOKEN",
  "TELEGRAM_OIDC_CLIENT_ID", "TELEGRAM_OIDC_CLIENT_SECRET", "TELEGRAM_REDIRECT_URI",
  "TELEGRAM_TIMER_BOT_TOKEN", "TELEGRAM_WEBHOOK_SECRET", "WEBAUTHN_ORIGIN", "WEBAUTHN_RP_ID"
];

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (["node_modules", ".netlify", "dist"].includes(entry.name)) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) await walk(path);
    else if (entry.isFile()) checked.push(path);
  }
}
await walk(root);

for (const path of checked.filter(path => /\.(mjs|js|cjs)$/.test(path))) {
  const result = spawnSync(process.execPath, ["--check", path], { encoding: "utf8" });
  if (result.status !== 0) failures.push(`${relative(root, path)}: ${result.stderr || result.stdout}`);
}
for (const path of checked.filter(path => path.endsWith(".gs"))) {
  const temporaryPath = join(root, ".apps-script-build-check.cjs");
  try {
    await writeFile(temporaryPath, await readFile(path, "utf8"), "utf8");
    const result = spawnSync(process.execPath, ["--check", temporaryPath], { encoding: "utf8" });
    if (result.status !== 0) failures.push(`${relative(root, path)}: ${result.stderr || result.stdout}`);
  } finally { await unlink(temporaryPath).catch(() => {}); }
}

const config = await readFile(join(root, "netlify/functions/_apps-script-config.mjs"), "utf8");
const api = await readFile(join(root, "netlify/functions/api.mjs"), "utf8");
const html = await readFile(join(root, "public/index.html"), "utf8");
const toml = await readFile(join(root, "netlify.toml"), "utf8");
const envExample = await readFile(join(root, "ENV.example"), "utf8");
let localEnvExample = null;
try { localEnvExample = await readFile(join(root, ".env.example"), "utf8"); }
catch (error) { if (error?.code !== "ENOENT") throw error; }
if (localEnvExample !== null && localEnvExample !== envExample) failures.push("When present, .env.example and canonical ENV.example must be identical.");
if (!envExample.includes("GEMINI_API_KEYS=") || !envExample.includes("GEMINI_API_ACCOUNT_LABELS")) failures.push("ENV.example must document additional Gemini backup keys and optional account labels.");
const gs = await readFile(join(root, "backend/apps-script/Google_Apps_Script_Backend.gs"), "utf8");
const appsScriptManifest = await readFile(join(root, "backend/apps-script/appsscript.json"), "utf8");
if (!appsScriptManifest || !appsScriptManifest.includes("timeZone")) failures.push("Apps Script manifest is missing or invalid.");
const telegramTimer = await readFile(join(root, "netlify/functions/telegram-timer.mjs"), "utf8");
const telegramSetup = await readFile(join(root, "netlify/functions/telegram-timer-setup.mjs"), "utf8");
const miniApp = await readFile(join(root, "public/telegram-mini-app.html"), "utf8");
const miniAppAuth = await readFile(join(root, "netlify/functions/telegram-miniapp-auth.mjs"), "utf8");
const telegramSchedule = await readFile(join(root, "netlify/functions/telegram-schedule.mjs"), "utf8");
const serviceWorker = await readFile(join(root, "public/sw.js"), "utf8");
const publicRoot = join(root, "public");
const localAssetRefs = [...html.matchAll(/(?:src|href)=["\'](\/(?:vendor|dashdark|icons|templates)\/[^"\']+)["\']/g)].map(match => match[1].split("?")[0]);
for (const asset of new Set(localAssetRefs)) {
  try { await readFile(join(publicRoot, asset.slice(1))); }
  catch { failures.push(`Referenced public asset is missing: ${asset}`); }
}
if (!html.includes("upsc-v132-runtime-visibility.css?v=134")) failures.push("Dashboard runtime visibility stylesheet is not linked.");
const cacheVersion = serviceWorker.match(/upsc-studio-shell-v(\d+)/)?.[1];
if (!cacheVersion || Number(cacheVersion) < 225) failures.push("Service worker cache version must be v225 or newer for the single-request CSAT release.");
if (!serviceWorker.includes("upsc-v132-runtime-visibility.css?v=134")) failures.push("Service worker app shell does not precache the dashboard visibility repair.");


if (!config.includes("process.env.APPS_SCRIPT_URL")) failures.push("Apps Script URL must be read from Netlify environment only.");
if (config.includes("script.google.com/macros/s/")) failures.push("A deployed Apps Script URL is hardcoded in source; remove it and use APPS_SCRIPT_URL.");
if (!api.includes("requestAppsScriptFollowingRedirects")) failures.push("Apps Script redirect handler is missing.");
if (!api.includes("async function appsScriptPing()") || !api.includes('action: "health"')) failures.push("Authenticated Apps Script health probe is missing.");
if (!api.includes("assertWebAuthnConfig")) failures.push("Explicit WebAuthn environment validation is missing.");
if (!gs.includes('if(action==="health")')) failures.push("Apps Script authenticated health action is missing.");
if (!toml.includes('functions = "netlify/functions"')) failures.push("Netlify functions directory is not configured.");
if (!html.includes("function gas(")) failures.push("Frontend API request helper is missing.");
if (!html.includes("function toggleProfileMenu()") || !html.includes("initProfileMenuAccessibility") || !html.includes("event.key==='ArrowDown'") || !html.includes("ref-profile-menu[hidden]")) failures.push("Profile dropdown arrow and keyboard navigation implementation is missing.");
const geminiModule = await readFile(join(root, "netlify/functions/_gemini-mcq.mjs"), "utf8");
const csatScheduler = await readFile(join(root, "netlify/functions/gemini-daily-csat-scheduler.mjs"), "utf8");
if (!csatScheduler.includes("Automatic CSAT generation is disabled") || !csatScheduler.includes("admin-json-import")) failures.push("Automatic CSAT generation must be disabled in favour of administrator JSON publishing.");
const geminiKeyPoolSource = await readFile(join(root, "netlify/functions/_gemini-api-keys.mjs"), "utf8");
if (!geminiKeyPoolSource.includes("env.GEMINI_CSAT_API_KEY")) failures.push("Legacy CSAT API credential must be included as an additional GS fallback account.");
if (!html.includes("adminDailyCsatJsonImport") || !html.includes("publishAdminDailyCsatJson") || !api.includes("importManualGeminiCsatBank")) failures.push("Admin manual daily CSAT JSON publisher is missing.");
if (api.includes("GEMINI_CSAT_API_KEY")) failures.push("API health checks must not require a separate CSAT Gemini API key.");
if (!api.includes('action === "getDailyConceptMcqBatch"') || !api.includes('appsScript("readDailyMcqBatch"')) failures.push("Authenticated spreadsheet-only daily MCQ retrieval API action is missing.");
if (!geminiModule.includes("responseSchema") || !geminiModule.includes("distractorMisconceptions")) failures.push("Gemini MCQ structured concept-diagnostic output schema is missing.");
if (!html.includes("generateDailyConceptMcqs()") || !html.includes("loadMoreDailyMcqBatch()") || !html.includes("submitDailyMcqBatch()") || !html.includes("selectDailyMcqOption(") || !html.includes("recordType:'error'")) failures.push("Daily MCQ all-at-once UI or automatic private error logging is missing.");
if (html.includes("process.env.GEMINI_API_KEY") || html.includes("generativelanguage.googleapis.com") || html.includes("AIza")) failures.push("Gemini API credentials or direct Gemini calls must not appear in frontend code.");
if (!envExample.includes("GEMINI_API_KEY=") || !envExample.includes("GEMINI_API_KEY_BACKUP=") || !envExample.includes("GEMINI_CSAT_API_KEY=")) failures.push("Primary, backup and legacy CSAT credentials must be documented for the shared GS account pool.");
if (!envExample.includes("GEMINI_MODEL=") || !envExample.includes("GEMINI_CSAT_MODEL=")) failures.push("Separate GS and CSAT Gemini model variables must be documented.");
if (!api.includes("geminiAccounts.length === 0") || !api.includes('"GEMINI_MODEL"')) failures.push("API health checks must accept the configured independent Gemini account pool and require the default model.");

const callbackAckAt = telegramTimer.indexOf('await acknowledge("Processing your request…")');
const adminResetAt = telegramTimer.indexOf('appsScript("adminReset"');
if (callbackAckAt < 0 || adminResetAt < 0 || callbackAckAt > adminResetAt) failures.push("Telegram admin callbacks must be acknowledged before slow Apps Script reset operations.");
if (!telegramTimer.includes('data.startsWith("timer|") || data.startsWith("check|")')) failures.push("Legacy timer/checklist callbacks must be redirected to the Telegram Mini App.");
if (!telegramTimer.includes('if (callbackId && !callbackAcknowledged)')) failures.push("Telegram callback failure acknowledgement fallback is missing.");
if (!telegramSetup.includes('appsScript("saveTelegramTimerPanel"') || !telegramSetup.includes('"sendMessage"') || !telegramSetup.includes("Every explicit button press posts a fresh group message")) failures.push("Every Telegram timer setup button press must post a fresh group panel and attempt to persist its reference.");
if (!gs.includes('if(action==="getTelegramTimerPanel")') || !gs.includes('if(action==="saveTelegramTimerPanel")')) failures.push("Apps Script Telegram timer panel registry actions are missing.");
if (!miniApp.includes("window.Telegram") || !miniApp.includes("getTelegramGroupChecklistSummary") || !miniApp.includes("sharedStartBtn")) failures.push("Telegram Mini App must include Telegram launch integration, shared progress and shared timer controls.");
if (!miniAppAuth.includes('createHmac("sha256", "WebAppData")') || !miniAppAuth.includes('timingSafeEqual') || !miniAppAuth.includes("ALLOWED_TELEGRAM_IDS")) failures.push("Telegram Mini App server-side signature verification and approved-account gate are missing.");
if (!telegramSetup.includes('"setChatMenuButton"') || !telegramSetup.includes('startapp=study')) failures.push("Telegram Mini App menu button and group deep link setup are missing.");
if (!telegramSetup.includes("setupWarnings.push") || !telegramSetup.includes("const panel = await telegram(tokenBot, \"sendMessage\"")) failures.push("Optional Telegram setup steps must not block the fresh group timer post.");
if (!telegramSetup.includes("menuButtonConfigured") || !telegramSetup.includes("webhookRegistered")) failures.push("Telegram setup response must report webhook and menu-button configuration independently from group posting.");
if (!telegramSetup.includes('"pinChatMessage"') || !telegramSetup.includes("buttonPanelPinned") || !telegramSetup.includes("pinWarning")) failures.push("Telegram group Mini App launch panel must be pinned when bot permissions allow, with a graceful warning otherwise.");
if (!api.includes('action === "getTelegramGroupChecklistSummary"')) failures.push("Authenticated two-student checklist summary route is missing.");
if (!api.includes('action === "getTelegramDailyPlan"')) failures.push("Telegram Mini App daily-plan API route is missing.");
if (!api.includes('action === "toggleTelegramChecklist"')) failures.push("Telegram checklist toggle API route is missing.");
if (!miniApp.includes("api('setTelegramChecklist',dateIST(),id,desired)")) failures.push("Mini App checklist must persist the desired checked state with the stable published task ID.");
if (!gs.includes('transition: { changed, action, previousStatus: previousState.status, previousElapsedMs, logged, duplicateLog }')) failures.push("Timer transition metadata must be returned atomically from Apps Script.");
if (!api.includes('transition.changed === true')) failures.push("Timer announcements must depend on the atomic timer transition result.");
if (!api.includes('date !== indiaDateApi_()')) failures.push("Partner checklist summary must be restricted to today's checklist.");
if (!miniApp.includes('id="retryBtn"') || !miniApp.includes('refreshTimers()') || !miniApp.includes('refreshProgress()')) failures.push("Mini App retry and authoritative refresh handling are missing.");
if (!gs.includes('checklistDataAvailable: s.checklistDataAvailable !== false')) failures.push("Weekly report must preserve checklist-history availability metadata.");
if (!telegramSchedule.includes('minute >= scheduledMinute')) failures.push("Scheduled reminders must remain eligible after their scheduled minute until delivered.");
if (!telegramSchedule.includes('needsMiniAppLink') || !telegramSchedule.includes('TELEGRAM_NOTIFY_BOT_TOKEN')) failures.push("Scheduled group reminders must remain separate messages with a Mini App entry link.");
if (serviceWorker.includes("cache.put('/index.html', response.clone())") && !serviceWorker.includes("url.pathname === '/telegram-mini-app.html'")) failures.push("Service worker must not cache the Telegram Mini App as the offline dashboard index.");
const miniAppScripts = [...miniApp.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(match => match[1]).filter(script => script.trim());
for (const script of miniAppScripts) {
  const temp = join(root, ".telegram-mini-app-build-check.js");
  try { await writeFile(temp, script, "utf8"); const result = spawnSync(process.execPath, ["--check", temp], { encoding: "utf8" }); if (result.status !== 0) failures.push(`Telegram Mini App inline JavaScript: ${result.stderr || result.stdout}`); }
  finally { await unlink(temp).catch(() => {}); }
}
for (const name of requiredEnv) {
  if (!new RegExp(`^${name}=`, "m").test(envExample)) failures.push(`Environment template is missing ${name}.`);
}
const envNames = [...envExample.matchAll(/^([A-Z0-9_]+)=/gm)].map(match => match[1]);
if (requiredEnv.some(name => !envNames.includes(name)) || envNames.some(name => !requiredEnv.includes(name) && !["GEMINI_API_KEY", "GEMINI_API_KEY_BACKUP", "GEMINI_API_KEYS", "GEMINI_CSAT_API_KEY", "GEMINI_MODEL", "GEMINI_CSAT_MODEL"].includes(name))) failures.push("ENV.example must contain required variables and only optional shared Gemini key/model settings.");
if (envExample.includes("GEMINI_FALLBACK_MODELS")) failures.push("Fallback configuration must not appear in the public ENV.example template.");
const mcqScheduler = await readFile(join(root, "netlify/functions/gemini-daily-mcq-scheduler.mjs"), "utf8");
if (!mcqScheduler.includes('process.env.GEMINI_FALLBACK_MODELS') || !mcqScheduler.includes('generateDailyConceptMcqs(context')) failures.push("Fallback configuration and generation must remain server-side in the scheduled MCQ worker.");
if (api.includes("model: generated.model")) failures.push("API responses must not disclose the selected Gemini fallback model.");
if (geminiModule.includes("failures.map(x=>`${x.model}")) failures.push("Aggregated Gemini errors must not disclose configured fallback model identifiers.");
const publicAndDocs = checked.filter(path => path.startsWith(publicRoot) || path.startsWith(join(root, "documentation")));
for (const path of publicAndDocs) {
  const content = await readFile(path, "utf8").catch(() => "");
  if (/gemini-4-neon|gemini-3\.8-flash|gemini-3\.5-flash-lite/i.test(content)) failures.push(`Private fallback model identifiers must not appear in public assets or documentation: ${relative(root, path)}`);
}

const frontendActions = [...html.matchAll(/\bgas\(\s*['"]([^'"]+)['"]/g)].map(match => match[1]);
const apiActions = new Set([...api.matchAll(/action\s*===\s*"([^"]+)"/g)].map(match => match[1]));
apiActions.add("deleteRecord");
for (const action of new Set(frontendActions)) if (!apiActions.has(action)) failures.push(`Frontend action has no API route: ${action}`);

const packageJson = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
if (packageJson.type !== "module") failures.push("package.json must declare type=module.");
if (failures.length) {
  console.error("Build validation failed:");
  for (const failure of failures) console.error(" - " + failure);
  process.exit(1);
}
console.log("Static implementation validation passed.");
console.log(`Checked ${checked.length} project files; JS/Apps Script syntax, environment template and frontend API mappings are valid.`);
console.log("No live service requests were made.");

if (!api.includes('appsScript("saveGeminiMcqPool"') || !api.includes('appsScript("readDailyMcqBatch"')) failures.push("Shared 40-question server pool and spreadsheet-only student retrieval API are missing.");
if (!gs.includes("function claimGeminiMcqBatch_" ) || !gs.includes("GEMINI_MCQ_POOL") || !gs.includes("GEMINI_MCQ_CLAIMS")) failures.push("Persistent shared question bank or per-student non-repeat ledger is missing.");
