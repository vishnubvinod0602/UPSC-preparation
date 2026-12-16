import { adapt } from "./_compat.mjs";
import { jwtVerify } from "jose";
function json(statusCode, body) { return { statusCode, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }, body: JSON.stringify(body) }; }
function env(name) { const value = process.env[name]; if (!value) throw new Error(`Missing Netlify environment variable: ${name}`); return value; }
function cookies(header = "") { return Object.fromEntries(header.split(";").map(x => x.trim()).filter(Boolean).map(x => { const i=x.indexOf("="); return [decodeURIComponent(x.slice(0,i)),decodeURIComponent(x.slice(i+1))]; })); }
async function handler(event) {
  try {
    if (event.httpMethod !== "POST") return json(405, { ok:false, error:"POST required." });
    const secret = new TextEncoder().encode(env("SESSION_SECRET"));
    const token = cookies(event.headers.cookie || "").study_session;
    if (!token) return json(401, { ok:false, error:"Sign in with Telegram first." });
    const { payload } = await jwtVerify(token, secret, { issuer:"upsc-study-group", audience:"upsc-study-group" });
    const ids = env("ALLOWED_TELEGRAM_IDS").split(",").map(x=>x.trim());
    const id = String(payload.tgId || "");
    if (!ids.includes(id) || id !== String(env("ADMIN_TELEGRAM_ID"))) return json(403, { ok:false, error:"Administrator access only." });
    const webhookSecret = env("TELEGRAM_WEBHOOK_SECRET");
    if (!/^[A-Za-z0-9_-]{32,256}$/.test(webhookSecret)) return json(500, { ok:false, error:"TELEGRAM_WEBHOOK_SECRET must be 32–256 characters using letters, numbers, underscore or hyphen." });
    const base = new URL(event.rawUrl).origin;
    const webhookUrl = `${base}/.netlify/functions/telegram-timer`;
    const tokenBot = env("TELEGRAM_NOTIFY_BOT_TOKEN");
    const response = await fetch(`https://api.telegram.org/bot${tokenBot}/setWebhook`, { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({ url:webhookUrl, secret_token:webhookSecret, allowed_updates:["message"], drop_pending_updates:false }) });
    const result = await response.json();
    if (!response.ok || result.ok !== true) return json(502,{ok:false,error:result.description || "Telegram webhook registration failed."});
    const meResponse = await fetch(`https://api.telegram.org/bot${tokenBot}/getMe`);
    const me = await meResponse.json();
    if (!meResponse.ok || me.ok !== true) return json(502,{ok:false,error:"Webhook registered, but bot identity lookup failed."});
    await fetch(`https://api.telegram.org/bot${tokenBot}/setMyCommands`, { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({ commands:[{command:"timer",description:"Start, pause, resume, stop or check a study timer"}] }) });
    return json(200,{ok:true,webhookRegistered:true,botUsername:me.result.username,webhookPath:"/.netlify/functions/telegram-timer",groupChatConfigured:true,instructions:`In the group, use /timer@${me.result.username} help. Do not disable Telegram privacy mode.`});
  } catch (error) { return json(500,{ok:false,error:error && error.message ? error.message : "Webhook setup failed."}); }
}
export default adapt(handler);
