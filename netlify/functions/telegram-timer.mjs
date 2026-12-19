import { adapt } from "./_compat.mjs";
import { getAppsScriptConfig, getAppsScriptSecret } from "./_apps-script-config.mjs";
import { timerKeyboard, adminKeyboard, confirmKeyboard, timerPanelText } from "./_telegram-keyboards.mjs";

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
async function handler(event) {
  let callbackId = "";
  let callbackAcknowledged = false;
  const acknowledge = async (text = "Processing…", showAlert = false) => {
    if (!callbackId || callbackAcknowledged) return;
    await telegram("answerCallbackQuery", { callback_query_id: callbackId, text, show_alert: showAlert });
    callbackAcknowledged = true;
  };
  try {
    if (event.httpMethod !== "POST") return json(405, { ok: false, error: "POST required." });
    const expected = env("TELEGRAM_WEBHOOK_SECRET");
    const supplied = event.headers["x-telegram-bot-api-secret-token"] || event.headers["X-Telegram-Bot-Api-Secret-Token"] || "";
    if (supplied !== expected) return json(401, { ok: false, error: "Unauthorized webhook." });
    const update = JSON.parse(event.body || "{}");
    const callback = update.callback_query;
    callbackId = String(callback?.id || "");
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
      await acknowledge("This control is not available to this account.", true);
      return json(200, { ok: true, ignored: true });
    }

    const data = String(callback.data || "");
    if (data.startsWith("timer|") || data.startsWith("check|")) {
      await acknowledge("Timers and checklists have moved to the UPSC Study Mini App. Open the group study panel.");
      return json(200, { ok: true, migrated: true });
    }
    const adminMatch = /^admin\|(open|back|reset\|(day|week|complete|record)|confirm\|([a-f0-9]{32})|cancel\|([a-f0-9]{32}))$/.exec(data);
    if (!adminMatch) {
      await acknowledge("Invalid timer button.", true);
      return json(200, { ok: true, ignored: true });
    }
    if (adminMatch && senderId !== String(env("ADMIN_TELEGRAM_ID"))) {
      await acknowledge("Administrator access only.", true);
      return json(200, { ok: true, ignored: true });
    }
    // Acknowledge immediately after authorization and payload validation, before any Apps Script or Telegram edits.
    await acknowledge("Processing your request…");
    if (adminMatch) {
      const [, command, resetScope, confirmToken, cancelToken] = adminMatch;
      if (command === "open") {
        await telegram("editMessageText", { chat_id: message.chat.id, message_id: message.message_id,
          text: "⚙ UPSC ADMIN MODE\n\nChoose a reset operation. Every operation requires a separate confirmation.\n\n• Day Reset: today's timer data only\n• Week Reset: this week's timer data only\n• Complete Timer Reset: all timer data\n• Record Reset: all learning records, MRI and timer data; logins and authentication are preserved.", reply_markup: adminKeyboard() });
        return json(200, { ok: true });
      }
      if (command === "back") {
        const bot = await telegram("getMe", {});
        const miniAppLink = `https://t.me/${bot.username}?startapp=study`;
        await telegram("editMessageText", { chat_id: message.chat.id, message_id: message.message_id,
          text: timerPanelText("Open the Mini App for timers and checklists."), reply_markup: timerKeyboard(miniAppLink) });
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
        return json(200, { ok: true, cancelled });
      }
      if (command.startsWith("reset|")) {
        const scope = resetScope;
        const labels = { day: "TODAY'S TIMER DATA", week: "THIS WEEK'S TIMER DATA", complete: "ALL TIMER DATA", record: "ALL PLATFORM RECORDS INCLUDING MRI AND TIMER DATA" };
        const user = { id: senderId, name: String(sender.first_name || "Admin"), username: String(sender.username || ""), isAdmin: true };
        const prepared = await appsScript("prepareAdminReset", [{ scope }], user);
        await telegram("editMessageText", { chat_id: message.chat.id, message_id: message.message_id,
          text: `⚠ CONFIRM ${labels[scope]} RESET\n\n${scope === "record" ? "This permanently deletes both students' saved learning records, mock results, revision data, MRI, timer history, weekly report snapshots and sent-notification history. Login accounts, passkeys, passphrases, encryption salt, app configuration and admin access remain." : "This permanently deletes the selected timer data and may clear active timer sessions in the selected period."}\n\nThis confirmation expires in 5 minutes and can be used only once. Are you sure?`, reply_markup: confirmKeyboard(prepared.token) });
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
        return json(200, { ok: true });
      }
    }
  } catch (error) {
    console.error("[telegram-timer] button processing failed", error && error.message ? error.message : "Unknown error");
    if (callbackId && !callbackAcknowledged) {
      try { await acknowledge("The request could not be started. Please try again.", true); }
      catch (ackError) { console.warn("[telegram-timer] callback acknowledgement failed", ackError && ackError.message ? ackError.message : "Unknown error"); }
    }
    if (callbackId && callbackAcknowledged) {
      try {
        const update = JSON.parse(event.body || "{}");
        const chatId = update.callback_query?.message?.chat?.id;
        if (chatId) await telegram("sendMessage", { chat_id: chatId, text: "⚠️ The bot could not finish updating this panel. The timer action may already have been processed; check the timer status before pressing again. Contact the administrator if the issue continues." });
      } catch (notifyError) { console.warn("[telegram-timer] failure notification could not be sent", notifyError && notifyError.message ? notifyError.message : "Unknown error"); }
    }
    return json(200, { ok: false, error: error && error.message ? error.message : "Timer button failed." });
  }
}
export default adapt(handler);
