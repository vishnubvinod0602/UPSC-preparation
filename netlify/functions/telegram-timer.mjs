import { adapt } from "./_compat.mjs";
import { getAppsScriptConfig, getAppsScriptSecret } from "./_apps-script-config.mjs";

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
  const { url } = getAppsScriptConfig();
  const response = await fetch(url, {
    method: "POST", redirect: "follow", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ secret: getAppsScriptSecret(), action, args, user })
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
function timerKeyboard() {
  const rows = [];
  for (const [mode, label] of [["individual", "👤 MY TIMER"], ["shared", "👥 SHARED TIMER"]]) {
    rows.push([{ text: label, callback_data: `timer|${mode}|state` }]);
    rows.push([
      { text: "▶ Start", callback_data: `timer|${mode}|start` },
      { text: "⏸ Pause", callback_data: `timer|${mode}|pause` }
    ]);
    rows.push([
      { text: "▶ Resume", callback_data: `timer|${mode}|resume` },
      { text: "⏹ Stop", callback_data: `timer|${mode}|stop` },
      { text: "↻ Status", callback_data: `timer|${mode}|state` }
    ]);
  }
  rows.push([{ text: "⚙ Admin Mode", callback_data: "admin|open" }]);
  return { inline_keyboard: rows };
}
function adminKeyboard() {
  return { inline_keyboard: [
    [{ text: "🗓 Day Reset", callback_data: "admin|reset|day" }, { text: "📅 Week Reset", callback_data: "admin|reset|week" }],
    [{ text: "⏱ Complete Timer Reset", callback_data: "admin|reset|complete" }],
    [{ text: "🗑 Record Reset (ALL DATA)", callback_data: "admin|reset|record" }],
    [{ text: "↩ Back to Timer Controls", callback_data: "admin|back" }]
  ] };
}
function confirmKeyboard(token) {
  return { inline_keyboard: [
    [{ text: "⚠ CONFIRM RESET", callback_data: `admin|confirm|${token}` }],
    [{ text: "Cancel", callback_data: `admin|cancel|${token}` }]
  ] };
}
function timerPanelText(details = "Choose an action below.") {
  return `📚 UPSC STUDY TIMER\n\n${details}\n\n👤 My timer is private to the student who taps its buttons.\n👥 Shared timer is one session counted for both students (logged once).\n\nOnly the two authorised student accounts can use these controls.`;
}
function parseTimerCallback(data) {
  const match = /^timer\|(individual|shared)\|(state|start|pause|resume|stop)$/.exec(String(data || ""));
  return match ? { mode: match[1], action: match[2] } : null;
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
    const callback = update.callback_query;
    const message = callback?.message;
    const sender = callback?.from;
    if (!callback || !message?.chat || !sender) return json(200, { ok: true, ignored: true });

    const expectedChat = String(env("TELEGRAM_GROUP_CHAT_ID"));
    const senderId = String(sender.id);
    console.info("[telegram-timer] incoming Telegram button", {
      chatId: String(message.chat.id), chatType: String(message.chat.type || "unknown"),
      senderId, groupIdMatches: String(message.chat.id) === expectedChat,
      senderIsBot: Boolean(sender.is_bot)
    });
    if (String(message.chat.id) !== expectedChat || !allowedIds().includes(senderId) || sender.is_bot) {
      await telegram("answerCallbackQuery", { callback_query_id: callback.id, text: "This control is not available to this account.", show_alert: true });
      return json(200, { ok: true, ignored: true });
    }

    const data = String(callback.data || "");
    const adminMatch = /^admin\|(open|back|reset\|(day|week|complete|record)|confirm\|([a-f0-9]{32})|cancel\|([a-f0-9]{32}))$/.exec(data);
    if (adminMatch) {
      const isAdmin = senderId === String(env("ADMIN_TELEGRAM_ID"));
      if (!isAdmin) {
        await telegram("answerCallbackQuery", { callback_query_id: callback.id, text: "Administrator access only.", show_alert: true });
        return json(200, { ok: true, ignored: true });
      }
      const [, command, resetScope, confirmToken, cancelToken] = adminMatch;
      if (command === "open") {
        await telegram("editMessageText", { chat_id: message.chat.id, message_id: message.message_id,
          text: "⚙ UPSC ADMIN MODE\n\nChoose a reset operation. Every operation requires a separate confirmation.\n\n• Day Reset: today's timer data only\n• Week Reset: this week's timer data only\n• Complete Timer Reset: all timer data\n• Record Reset: all learning records, MRI and timer data; logins and authentication are preserved.", reply_markup: adminKeyboard() });
        await telegram("answerCallbackQuery", { callback_query_id: callback.id, text: "Admin mode opened." });
        return json(200, { ok: true });
      }
      if (command === "back") {
        await telegram("editMessageText", { chat_id: message.chat.id, message_id: message.message_id,
          text: timerPanelText("Choose an action below."), reply_markup: timerKeyboard() });
        await telegram("answerCallbackQuery", { callback_query_id: callback.id, text: "Back to timer controls." });
        return json(200, { ok: true });
      }
      if (command.startsWith("cancel|")) {
        const cancelUser = { id: senderId, name: String(sender.first_name || "Admin"), username: String(sender.username || ""), isAdmin: true };
        const cancellation = await appsScript("cancelAdminReset", [{ token: cancelToken }], cancelUser);
        const cancelled = cancellation.cancelled === true;
        const notice = cancelled
          ? "Reset cancelled. No data was changed."
          : "This confirmation is no longer pending. It may have expired or the reset may already have started.";
        await telegram("editMessageText", { chat_id: message.chat.id, message_id: message.message_id,
          text: `⚙ UPSC ADMIN MODE\n\n${notice}\n\nChoose a reset operation.`, reply_markup: adminKeyboard() });
        await telegram("answerCallbackQuery", { callback_query_id: callback.id,
          text: cancelled ? "Reset cancelled." : "Cancellation was too late or this confirmation is no longer active.", show_alert: !cancelled });
        return json(200, { ok: true, cancelled });
      }
      if (command.startsWith("reset|")) {
        const scope = resetScope;
        const labels = { day: "TODAY'S TIMER DATA", week: "THIS WEEK'S TIMER DATA", complete: "ALL TIMER DATA", record: "ALL PLATFORM RECORDS INCLUDING MRI AND TIMER DATA" };
        const user = { id: senderId, name: String(sender.first_name || "Admin"), username: String(sender.username || ""), isAdmin: true };
        const prepared = await appsScript("prepareAdminReset", [{ scope }], user);
        await telegram("editMessageText", { chat_id: message.chat.id, message_id: message.message_id,
          text: `⚠ CONFIRM ${labels[scope]} RESET\n\n${scope === "record" ? "This permanently deletes both students' saved learning records, mock results, revision data, MRI, timer history, weekly report snapshots and sent-notification history. Login accounts, passkeys, passphrases, encryption salt, app configuration and admin access remain." : "This permanently deletes the selected timer data and may clear active timer sessions in the selected period."}\n\nThis confirmation expires in 5 minutes and can be used only once. Are you sure?`, reply_markup: confirmKeyboard(prepared.token) });
        await telegram("answerCallbackQuery", { callback_query_id: callback.id, text: "Review the reset scope and confirm." });
        return json(200, { ok: true });
      }
      if (command.startsWith("confirm|")) {
        const user = { id: senderId, name: String(sender.first_name || "Admin"), username: String(sender.username || ""), isAdmin: true };
        const result = await appsScript("adminReset", [{ token: confirmToken }], user);
        const scope = result.scope;
        const success = result.ok !== false && !result.partial;
        const statusLabel = success ? "COMPLETE" : "PARTIAL / FAILED — CHECK DETAILS";
        const errorLines = Array.isArray(result.errors) && result.errors.length ? `\nIssues: ${result.errors.join(" | ")}` : "";
        const messageText = scope === "record"
          ? `${success ? "✅" : "⚠️"} RECORD RESET ${statusLabel}\nDeleted rows: ${JSON.stringify(result.deletedRows || {})}\nStudent logins, passkeys, passphrases, encryption salt, app configuration and admin access were preserved.\nAudit logged: ${result.auditLogged ? "Yes" : "No — check Apps Script logs."}${errorLines}`
          : `${success ? "✅" : "⚠️"} ${scope.toUpperCase()} TIMER RESET ${statusLabel}\nDeleted sessions: ${result.deletedSessions || 0}\nCleared active timers: ${result.clearedActiveTimers || 0}\nAudit logged: ${result.auditLogged ? "Yes" : "No — check Apps Script logs."}${errorLines}`;
        await telegram("editMessageText", { chat_id: message.chat.id, message_id: message.message_id, text: messageText + "\n\nAdmin controls:", reply_markup: adminKeyboard() });
        await telegram("answerCallbackQuery", { callback_query_id: callback.id, text: result.ok === false ? "Reset had errors; review details." : "Reset processed.", show_alert: true });
        return json(200, { ok: true });
      }
    }
    const selection = parseTimerCallback(callback.data);
    if (!selection) {
      await telegram("answerCallbackQuery", { callback_query_id: callback.id, text: "Invalid timer button.", show_alert: true });
      return json(200, { ok: true, ignored: true });
    }
    const user = {
      id: senderId,
      name: String(sender.first_name || "Student"),
      username: String(sender.username || ""),
      isAdmin: senderId === String(env("ADMIN_TELEGRAM_ID"))
    };
    const result = await appsScript("studyTimer", [{ mode: selection.mode, action: selection.action }], user);
    const timer = result.timer;
    const label = selection.mode === "shared" ? "👥 Shared group timer" : "👤 Your individual timer";
    const state = timer.status === "running" ? "🟢 RUNNING" : timer.status === "paused" ? "🟡 PAUSED" : "⚪ NOT RUNNING";
    const details = `${label}\nStatus: ${state}\nElapsed: ${duration(timer.elapsedMs)}\nAction: ${selection.action.toUpperCase()}`;
    await telegram("answerCallbackQuery", { callback_query_id: callback.id, text: `${selection.mode === "shared" ? "Shared" : "Personal"} timer: ${timer.status}.` });
    await telegram("editMessageText", {
      chat_id: message.chat.id,
      message_id: message.message_id,
      text: timerPanelText(details),
      reply_markup: timerKeyboard()
    });
    return json(200, { ok: true });
  } catch (error) {
    console.error("[telegram-timer] button processing failed", error && error.message ? error.message : "Unknown error");
    return json(200, { ok: false, error: error && error.message ? error.message : "Timer button failed." });
  }
}
export default adapt(handler);
