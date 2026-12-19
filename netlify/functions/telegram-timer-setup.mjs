import { adapt } from "./_compat.mjs";
import { jwtVerify } from "jose";
import { getAppsScriptConfig, getAppsScriptSecret } from "./_apps-script-config.mjs";
import { timerKeyboard, timerPanelText } from "./_telegram-keyboards.mjs";

function json(statusCode, body) {
  return { statusCode, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }, body: JSON.stringify(body) };
}
function env(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing Netlify environment variable: ${name}`);
  return value;
}
function cookies(header = "") {
  return Object.fromEntries(header.split(";").map(x => x.trim()).filter(Boolean).map(x => {
    const i = x.indexOf("=");
    return [decodeURIComponent(x.slice(0, i)), decodeURIComponent(x.slice(i + 1))];
  }));
}
async function appsScript(action, args, user) {
  const { url } = getAppsScriptConfig();
  const response = await fetch(url, {
    method: "POST", redirect: "follow", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ secret: getAppsScriptSecret(), action, args, user })
  });
  const result = await response.json();
  if (!response.ok || result.ok !== true) throw new Error(result.error || `Apps Script ${action} failed.`);
  return result;
}
async function telegram(token, method, payload) {
  const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload)
  });
  const result = await response.json();
  if (!response.ok || result.ok !== true) {
    const error = new Error(result.description || `Telegram ${method} failed.`);
    error.telegramDescription = String(result.description || "");
    throw error;
  }
  return result.result;
}
async function handler(event) {
  try {
    if (event.httpMethod !== "POST") return json(405, { ok: false, error: "POST required." });
    const secret = new TextEncoder().encode(env("SESSION_SECRET"));
    const token = cookies(event.headers.cookie || "").study_session;
    if (!token) return json(401, { ok: false, error: "Sign in with Telegram first." });
    const { payload } = await jwtVerify(token, secret, { issuer: "upsc-study-group", audience: "upsc-study-group" });
    const ids = env("ALLOWED_TELEGRAM_IDS").split(",").map(x => x.trim());
    const id = String(payload.tgId || "");
    if (!ids.includes(id) || id !== String(env("ADMIN_TELEGRAM_ID"))) return json(403, { ok: false, error: "Administrator access only." });

    const webhookSecret = env("TELEGRAM_WEBHOOK_SECRET");
    if (!/^[A-Za-z0-9_-]{32,256}$/.test(webhookSecret)) {
      return json(500, { ok: false, error: "TELEGRAM_WEBHOOK_SECRET must be 32–256 characters using letters, numbers, underscore or hyphen." });
    }
    const base = new URL(event.rawUrl).origin;
    const webhookUrl = `${base}/.netlify/functions/telegram-timer`;
    const tokenBot = env("TELEGRAM_TIMER_BOT_TOKEN");
    const chatId = String(env("TELEGRAM_GROUP_CHAT_ID"));
    const adminUser = { id, name: String(payload.name || "Telegram Admin"), username: "", isAdmin: true };

    const miniAppUrl = `${base}/telegram-mini-app.html`;
    const webhook = await telegram(tokenBot, "setWebhook", {
      url: webhookUrl, secret_token: webhookSecret,
      allowed_updates: ["callback_query"], drop_pending_updates: false
    });
    const me = await telegram(tokenBot, "getMe", {});
    const miniAppDeepLink = `https://t.me/${me.username}?startapp=study`;
    await telegram(tokenBot, "setChatMenuButton", { menu_button: { type: "web_app", text: "UPSC Study", web_app: { url: miniAppUrl } } });

    // Retrieve the previously posted panel reference from Apps Script.
    const saved = await appsScript("getTelegramTimerPanel", [{ chatId }], adminUser);
    let messageId = Number(saved.messageId || 0);
    let panelUpdated = false;
    let panelCreated = false;

    if (messageId > 0) {
      try {
        await telegram(tokenBot, "editMessageText", {
          chat_id: chatId, message_id: messageId,
          text: timerPanelText(), reply_markup: timerKeyboard(miniAppDeepLink)
        });
        panelUpdated = true;
      } catch (error) {
        // Telegram reports this when the existing panel already has the desired text/keyboard.
        if (/message is not modified/i.test(String(error.telegramDescription || error.message))) {
          panelUpdated = true;
        } else {
          messageId = 0;
        }
      }
    }

    if (!panelUpdated) {
      const panel = await telegram(tokenBot, "sendMessage", {
        chat_id: chatId, text: timerPanelText(), reply_markup: timerKeyboard(miniAppDeepLink)
      });
      messageId = Number(panel.message_id || 0);
      if (!Number.isSafeInteger(messageId) || messageId <= 0) throw new Error("Telegram created the timer panel but did not return a valid message ID.");
      panelCreated = true;
    }

    await appsScript("saveTelegramTimerPanel", [{ chatId, messageId }], adminUser);

    // Keep the group entry point easy to find. Pinning is best-effort because
    // Telegram requires the bot to have pin-message permission in the group.
    let panelPinned = false;
    let pinWarning = "";
    try {
      await telegram(tokenBot, "pinChatMessage", {
        chat_id: chatId, message_id: messageId, disable_notification: true
      });
      panelPinned = true;
    } catch (error) {
      pinWarning = error.telegramDescription || error.message || "Could not pin the Mini App launch message.";
      console.warn("[telegram-timer-setup] Mini App panel could not be pinned:", pinWarning);
    }

    return json(200, {
      ok: true, webhookRegistered: true, buttonPanelPosted: true,
      buttonPanelUpdated: panelUpdated, buttonPanelCreated: panelCreated,
      buttonPanelPinned: panelPinned, pinWarning,
      botUsername: me.username, webhookPath: "/.netlify/functions/telegram-timer",
      groupChatConfigured: true, panelMessageId: messageId,
      instructions: panelPinned
        ? "The reusable Mini App launch panel is posted, updated and pinned in the Telegram group."
        : "The reusable Mini App launch panel is posted and saved. Grant the bot pin-message permission in the group, then run setup again to pin it."
    });
  } catch (error) {
    console.error("[telegram-timer-setup] setup failed", error && error.message ? error.message : "Unknown error");
    return json(500, { ok: false, error: error && error.message ? error.message : "Webhook setup failed." });
  }
}
export default adapt(handler);
