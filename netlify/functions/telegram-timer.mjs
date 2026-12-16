import { adapt } from "./_compat.mjs";

function json(statusCode, body) {
  return { statusCode, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }, body: JSON.stringify(body) };
}
function env(name) { const value = process.env[name]; if (!value) throw new Error(`Missing Netlify environment variable: ${name}`); return value; }
function allowedIds() {
  const ids = env("ALLOWED_TELEGRAM_IDS").split(",").map(x => x.trim()).filter(Boolean);
  if (ids.length !== 2 || ids.some(x => !/^\d+$/.test(x)) || new Set(ids).size !== 2) throw new Error("ALLOWED_TELEGRAM_IDS must contain exactly two different numeric Telegram user IDs.");
  return ids;
}
async function appsScript(action, args, user) {
  const response = await fetch(env("APPS_SCRIPT_URL"), {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ secret: env("NETLIFY_API_SECRET"), action, args, user })
  });
  const result = await response.json();
  if (!response.ok || result.ok !== true) throw new Error(result.error || "Timer service request failed.");
  return result;
}
async function telegram(method, payload) {
  const response = await fetch(`https://api.telegram.org/bot${env("TELEGRAM_TIMER_BOT_TOKEN")}/${method}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload)
  });
  const result = await response.json();
  if (!response.ok || result.ok !== true) throw new Error(result.description || `Telegram ${method} failed.`);
  return result.result;
}
function parseCommand(text) {
  const parts = String(text || "").trim().split(/\s+/);
  if (!parts.length || !/^\/timer(?:@[A-Za-z0-9_]+)?$/i.test(parts[0])) return null;
  const action = String(parts[1] || "help").toLowerCase();
  const target = String(parts[2] || "").toLowerCase();
  if (action === "help" && !target) return { action, mode: "" };
  const mode = ["me", "individual", "personal"].includes(target) ? "individual" : ["group", "shared", "both"].includes(target) ? "shared" : "";
  if (!mode || !["start", "pause", "resume", "stop", "status"].includes(action)) return { invalid: true };
  return { action, mode };
}
function helpText(botUsername) {
  const cmd = `/timer@${botUsername}`;
  return `Study timer commands\n\nIndividual timer (only your own):\n${cmd} start me\n${cmd} pause me\n${cmd} resume me\n${cmd} stop me\n${cmd} status me\n\nShared timer (counts equally for both; logged once):\n${cmd} start group\n${cmd} pause group\n${cmd} resume group\n${cmd} stop group\n${cmd} status group\n\nOnly the two approved student Telegram accounts can control timers.`;
}
function duration(ms) {
  const s = Math.floor(Math.max(0, Number(ms || 0)) / 1000);
  return [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map(x => String(x).padStart(2, "0")).join(":");
}
async function handler(event) {
  try {
    if (event.httpMethod !== "POST") return json(405, { ok: false, error: "POST required." });
    const expected = env("TELEGRAM_WEBHOOK_SECRET");
    const supplied = event.headers["x-telegram-bot-api-secret-token"] || event.headers["X-Telegram-Bot-Api-Secret-Token"] || "";
    if (supplied !== expected) return json(401, { ok: false, error: "Unauthorized webhook." });
    const update = JSON.parse(event.body || "{}");
    const message = update.message || update.edited_message;
    if (!message || !message.chat || !message.from || !message.text) return json(200, { ok: true, ignored: true });
    const expectedChat = String(env("TELEGRAM_GROUP_CHAT_ID"));
    const senderId = String(message.from.id);
    // Diagnostic metadata only: no message text, tokens, secrets, or record data are logged.
    console.info("[telegram-timer] incoming Telegram message", {
      chatId: String(message.chat.id),
      chatType: String(message.chat.type || "unknown"),
      senderId,
      groupIdMatches: String(message.chat.id) === expectedChat,
      senderIsBot: Boolean(message.from.is_bot)
    });
    if (String(message.chat.id) !== expectedChat) {
      console.info("[telegram-timer] ignored: configured group ID does not match");
      return json(200, { ok: true, ignored: true });
    }
    if (!allowedIds().includes(senderId) || message.from.is_bot) {
      console.info("[telegram-timer] ignored: sender is not an approved student");
      return json(200, { ok: true, ignored: true });
    }
    const command = parseCommand(message.text);
    if (!command) return json(200, { ok: true, ignored: true });
    const botInfo = await telegram("getMe", {});
    let reply;
    if (command.action === "help" && !command.invalid) {
      reply = helpText(botInfo.username);
    } else if (command.invalid) {
      reply = `Invalid timer command.\nUse /timer@${botInfo.username} help`;
    } else {
      const user = { id: senderId, name: String(message.from.first_name || "Student"), username: String(message.from.username || ""), isAdmin: senderId === String(env("ADMIN_TELEGRAM_ID")) };
      const action = command.action === "status" ? "state" : command.action;
      const result = await appsScript("studyTimer", [{ mode: command.mode, action }], user);
      const timer = result.timer;
      const label = command.mode === "shared" ? "Shared group timer" : "Your individual timer";
      const state = timer.status === "running" ? "RUNNING" : timer.status === "paused" ? "PAUSED" : "NOT RUNNING";
      reply = `${label}\nStatus: ${state}\nElapsed: ${duration(timer.elapsedMs)}\n${command.mode === "shared" ? "This is one shared session for both students; combined time is counted once." : "This session belongs only to you."}`;
    }
    await telegram("sendMessage", { chat_id: message.chat.id, text: reply, reply_to_message_id: message.message_id, allow_sending_without_reply: true });
    return json(200, { ok: true });
  } catch (error) {
    // Keep diagnostic details in private Netlify logs; never send them to the Telegram group.
    console.error("[telegram-timer] processing failed", error && error.message ? error.message : "Unknown error");
    return json(200, { ok: false, error: error && error.message ? error.message : "Timer command failed." });
  }
}
export default adapt(handler);
