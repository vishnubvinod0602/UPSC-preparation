import { adapt } from "./_compat.mjs";
import { SignJWT } from "jose";
import { createHmac, timingSafeEqual } from "node:crypto";

const COOKIE = "Path=/; HttpOnly; Secure; SameSite=None; Max-Age=43200";
function json(statusCode, body, headers = {}) {
  return { statusCode, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers }, body: JSON.stringify(body) };
}
function env(name) { const value = String(process.env[name] || "").trim(); if (!value) throw new Error(`Missing ${name}.`); return value; }
function allowedIds() {
  const ids = env("ALLOWED_TELEGRAM_IDS").split(",").map(x => x.trim()).filter(Boolean);
  if (ids.length !== 2 || ids.some(x => !/^\d+$/.test(x)) || new Set(ids).size !== 2) throw new Error("ALLOWED_TELEGRAM_IDS must contain exactly two different numeric Telegram user IDs.");
  return ids;
}
function verifyInitData(initData, botToken) {
  if (typeof initData !== "string" || initData.length < 20 || initData.length > 8192) throw new Error("Telegram did not provide valid Mini App launch data.");
  const params = new URLSearchParams(initData);
  const hash = params.get("hash") || "";
  if (!/^[a-f0-9]{64}$/i.test(hash)) throw new Error("Invalid Telegram Mini App signature.");
  params.delete("hash");
  const entries = [...params.entries()].sort(([a], [b]) => a.localeCompare(b));
  const dataCheckString = entries.map(([key, value]) => `${key}=${value}`).join("\n");
  const secretKey = createHmac("sha256", "WebAppData").update(botToken).digest();
  const expected = createHmac("sha256", secretKey).update(dataCheckString).digest();
  const supplied = Buffer.from(hash, "hex");
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) throw new Error("Telegram Mini App signature verification failed.");
  const authDate = Number(params.get("auth_date"));
  const now = Math.floor(Date.now() / 1000);
  if (!Number.isSafeInteger(authDate) || authDate > now + 60 || now - authDate > 86400) throw new Error("Telegram Mini App launch data is older than 24 hours. Close and reopen the Mini App.");
  let user;
  try { user = JSON.parse(params.get("user") || "{}"); } catch { throw new Error("Telegram account data is invalid."); }
  if (!user || !/^\d+$/.test(String(user.id || "")) || user.is_bot) throw new Error("A valid personal Telegram account is required.");
  return user;
}
async function handler(event) {
  try {
    if (event.httpMethod !== "POST") return json(405, { ok: false, error: "POST required." });
    const body = JSON.parse(event.body || "{}");
    const botToken = env("TELEGRAM_TIMER_BOT_TOKEN");
    const telegramUser = verifyInitData(body.initData, botToken);
    const id = String(telegramUser.id);
    if (!allowedIds().includes(id)) return json(403, { ok: false, error: "This Telegram account is not one of the two approved students." });
    const telegramName = [telegramUser.first_name, telegramUser.last_name].filter(Boolean).join(" ").trim();
    const name = String(telegramName || telegramUser.username && `@${telegramUser.username}` || "Telegram user").trim().slice(0, 100);
    const username = String(telegramUser.username || "").slice(0, 64);
    const secret = new TextEncoder().encode(env("SESSION_SECRET"));
    if (secret.length < 32) throw new Error("SESSION_SECRET must contain at least 32 bytes.");
    const session = await new SignJWT({ tgId: id, name, username, authMethod: "telegram-mini-app" })
      .setProtectedHeader({ alg: "HS256" }).setIssuer("upsc-study-group").setAudience("upsc-study-group")
      .setIssuedAt().setExpirationTime("12h").sign(secret);
    return json(200, { ok: true, user: { id, name, username, isAdmin: id === env("ADMIN_TELEGRAM_ID") } }, { "Set-Cookie": `study_session=${encodeURIComponent(session)}; ${COOKIE}` });
  } catch (error) {
    console.error("[telegram-miniapp-auth]", error?.message || "Authentication failed");
    return json(400, { ok: false, error: error?.message || "Mini App authentication failed." });
  }
}
export default adapt(handler);
