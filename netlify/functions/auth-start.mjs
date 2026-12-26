
import { randomBytes, createHash } from "node:crypto";

const base64url = (buffer) =>
  Buffer.from(buffer).toString("base64url");

const makeCookie = (name, value) =>
  `${name}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`;


async function sendLoginBotAlert(detail) {
  try {
    const token = process.env.TELEGRAM_LOGIN_BOT_TOKEN;
    const chat = process.env.TELEGRAM_GROUP_CHAT_ID;
    if (!token || !chat) return;
    const safe = String(detail || "Login could not start.").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/(token|secret|password|authorization)(\s*[:=]\s*)[^\s,;]+/gi, "$1$2[redacted]").replace(/\s+/g, " ").trim().slice(0, 800);
    const stamp = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "medium" }).format(new Date());
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id: chat, text: `🚨 UPSC STUDY WEBSITE · Login could not start\nStage: Telegram auth start\n${safe}\nTime: ${stamp} IST` }), signal: AbortSignal.timeout(3000) });
    if (!response.ok) console.error("Login Bot auth-start alert HTTP", response.status);
  } catch (error) { console.error("Login Bot auth-start alert failed:", error?.message || "Unknown error"); }
}

export default async function handler() {
  try {
    const clientId = process.env.TELEGRAM_OIDC_CLIENT_ID;
    const redirectUri = process.env.TELEGRAM_REDIRECT_URI;
    let parsedRedirect;
    try { parsedRedirect = new URL(redirectUri); } catch { parsedRedirect = null; }

    if (!clientId || !redirectUri || !parsedRedirect || parsedRedirect.protocol !== "https:") {
      console.error("Missing Telegram OIDC environment variables.");
      await sendLoginBotAlert("Telegram OIDC environment configuration is missing or invalid.");

      return new Response(
        "Telegram OIDC configuration is missing in Netlify.",
        { status: 500 }
      );
    }

    // Generate secure OIDC values
    const state = base64url(randomBytes(32));
    const verifier = base64url(randomBytes(48));
    const nonce = base64url(randomBytes(24));

    // Generate PKCE challenge
    const challenge = base64url(
      createHash("sha256")
        .update(verifier)
        .digest()
    );

    // Telegram authorization endpoint
    const authorizationUrl = new URL(
      "https://oauth.telegram.org/auth"
    );

    const parameters = {
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "openid profile",
      state,
      nonce,
      code_challenge: challenge,
      code_challenge_method: "S256"
    };

    for (const [key, value] of Object.entries(parameters)) {
      authorizationUrl.searchParams.set(key, value);
    }

    // Prepare response headers and secure cookies
    const headers = new Headers();

    headers.set("Location", authorizationUrl.toString());
    headers.set("Cache-Control", "no-store");

    // State-scoped cookie names allow multiple login tabs without one attempt
    // overwriting another attempt's PKCE verifier or nonce.
    headers.append("Set-Cookie", makeCookie(`tg_state_${state}`, state));
    headers.append("Set-Cookie", makeCookie(`tg_verifier_${state}`, verifier));
    headers.append("Set-Cookie", makeCookie(`tg_nonce_${state}`, nonce));

    return new Response(null, {
      status: 302,
      headers
    });

  } catch (error) {
    console.error("Telegram auth-start error:", error);
    await sendLoginBotAlert(`${error?.name || "Error"}: ${error?.message || "Unable to start Telegram login."}`);

    return new Response(
      "Unable to start Telegram login.",
      { status: 500 }
    );
  }
}
