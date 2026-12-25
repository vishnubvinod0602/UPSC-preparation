
import {
  importJWK,
  jwtVerify,
  SignJWT
} from "jose";

const JWKS_URL =
  "https://oauth.telegram.org/.well-known/jwks.json";

const ALLOWED_ALGORITHMS = [
  "RS256",
  "ES256",
  "EdDSA",
  "ES256K"
];

const COOKIE_OPTIONS =
  "Path=/; HttpOnly; Secure; SameSite=Lax";

function authCookieNames(state) {
  return [`tg_state_${state}`, `tg_verifier_${state}`, `tg_nonce_${state}`];
}

function readCookies(request) {
  const header = request.headers.get("cookie") || "";
  const result = {};

  for (const item of header.split(";")) {
    const index = item.indexOf("=");

    if (index < 0) continue;

    const name = item.slice(0, index).trim();
    const value = item.slice(index + 1).trim();

    try {
      result[name] = decodeURIComponent(value);
    } catch {
      result[name] = value;
    }
  }

  return result;
}

function clearAuthCookies(headers, state = "") {
  const names = state ? authCookieNames(state) : [];
  for (const name of names) {
    headers.append(
      "Set-Cookie",
      `${name}=; ${COOKIE_OPTIONS}; Max-Age=0`
    );
  }
}

function redirect(location, status = 302) {
  const headers = new Headers({
    Location: location,
    "Cache-Control": "no-store"
  });

  return new Response(null, { status, headers });
}

async function sendLoginBotAlert(title, detail) {
  try {
    const token = process.env.TELEGRAM_LOGIN_BOT_TOKEN;
    const chat = process.env.TELEGRAM_GROUP_CHAT_ID;
    if (!token || !chat) return;
    const safe = value => String(value || "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/(Bearer\s+)[A-Za-z0-9._~-]+/gi, "$1[redacted]").replace(/(token|secret|password|authorization)(\s*[:=]\s*)[^\s,;]+/gi, "$1$2[redacted]").replace(/\s+/g, " ").trim().slice(0, 900);
    const stamp = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "medium" }).format(new Date());
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chat, text: `🚨 UPSC STUDY WEBSITE · ${safe(title)}\nStage: Telegram login\n${safe(detail)}\nTime: ${stamp} IST`, disable_web_page_preview: true }),
      signal: AbortSignal.timeout(3500)
    });
    if (!response.ok) console.error("Login Bot alert delivery returned HTTP", response.status);
    else { const result = await response.json().catch(() => ({})); if (!result.ok) console.error("Login Bot alert delivery failed:", result.description || "Telegram API error"); }
  } catch (error) { console.error("Login Bot alert could not be delivered:", error?.message || "Unknown error"); }
}

async function loginFailure(message, state = "", reportToGroup = true) {
  console.error("Telegram login failure:", message);
  if (reportToGroup) await sendLoginBotAlert("Telegram login failed", `Failure code: ${message}`);
  const response = redirect(`/?login_error=${encodeURIComponent(message)}`);
  clearAuthCookies(response.headers, state);
  return response;
}

export default async function handler(request) {
  try {
    const url = new URL(request.url);
    const query = url.searchParams;
    const cookies = readCookies(request);

    // Check Telegram authorization response.
    if (query.has("error")) {
      return await loginFailure("telegram_authorization_denied");
    }

    const code = query.get("code");
    const returnedState = query.get("state");
    const stateCookie = returnedState ? cookies[`tg_state_${returnedState}`] : "";
    const verifierCookie = returnedState ? cookies[`tg_verifier_${returnedState}`] : "";
    const nonceCookie = returnedState ? cookies[`tg_nonce_${returnedState}`] : "";

    if (!code || !returnedState || !stateCookie || returnedState !== stateCookie || !verifierCookie || !nonceCookie) {
      return await loginFailure("invalid_state", returnedState || "", true);
    }

    // Read environment configuration.
    const clientId =
      process.env.TELEGRAM_OIDC_CLIENT_ID;

    const clientSecret =
      process.env.TELEGRAM_OIDC_CLIENT_SECRET;

    const redirectUri =
      process.env.TELEGRAM_REDIRECT_URI;

    let parsedRedirect;
    try { parsedRedirect = new URL(redirectUri); } catch { parsedRedirect = null; }
    if (!clientId || !clientSecret || !redirectUri || !parsedRedirect || parsedRedirect.protocol !== "https:") {
      console.error(
        "Telegram OIDC configuration is incomplete."
      );

      return await loginFailure("oidc_configuration_error");
    }

    // Exchange authorization code for tokens.
    const basicAuth = Buffer.from(
      `${clientId}:${clientSecret}`
    ).toString("base64");

    const form = new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri,
      client_id: clientId,
      code_verifier: verifierCookie
    });

    const tokenResponse = await fetch(
      "https://oauth.telegram.org/token",
      {
        method: "POST",
        headers: {
          "Content-Type":
            "application/x-www-form-urlencoded",
          Authorization: `Basic ${basicAuth}`
        },
        body: form,
        signal: AbortSignal.timeout(15000)
      }
    );

    const responseText = await tokenResponse.text();

    let tokens;

    try {
      tokens = JSON.parse(responseText);
    } catch {
      tokens = {};
    }

    if (!tokenResponse.ok || !tokens.id_token) {
      console.error("Telegram token exchange failed:", {
        status: tokenResponse.status,
        error: tokens.error || "unknown_error",
        description:
          tokens.error_description || "No description"
      });

      return await loginFailure("token_exchange_failed", returnedState);
    }

    console.log("AUTH STEP 1: Token exchange successful.");

    // Read ID-token header.
    const tokenParts = tokens.id_token.split(".");

    if (tokenParts.length !== 3) {
      return await loginFailure("invalid_id_token");
    }

    let tokenHeader;

    try {
      tokenHeader = JSON.parse(
        Buffer.from(
          tokenParts[0],
          "base64url"
        ).toString("utf8")
      );
    } catch {
      return await loginFailure("invalid_id_token_header");
    }

    const algorithm = tokenHeader.alg;
    const keyId = tokenHeader.kid;

    if (
      !keyId ||
      !ALLOWED_ALGORITHMS.includes(algorithm)
    ) {
      return await loginFailure("unsupported_signing_algorithm");
    }

    // Fetch Telegram public signing keys.
    const jwksResponse = await fetch(
      JWKS_URL,
      {
        headers: {
          Accept: "application/json"
        },
        cache: "no-store"
      }
    );

    if (!jwksResponse.ok) {
      console.error(
        "Telegram JWKS request failed:",
        jwksResponse.status
      );

      return await loginFailure("jwks_fetch_failed");
    }

    const jwks = await jwksResponse.json();

    if (!Array.isArray(jwks.keys)) {
      return await loginFailure("invalid_jwks_format");
    }

    // Diagnostic signing-key information.
    console.log("Telegram signing-key diagnostic:", {
      tokenKid: keyId,
      tokenAlgorithm: algorithm,
      availableKeys: jwks.keys.map(key => ({
        kid: key.kid,
        alg: key.alg || "not specified",
        use: key.use || "not specified",
        kty: key.kty
      }))
    });

    // Match the public signing key.
    const signingKey = jwks.keys.find(
      key =>
        key.kid === keyId &&
        (!key.alg || key.alg === algorithm) &&
        (!key.use || key.use === "sig")
    );

    if (!signingKey) {
      return await loginFailure("signing_key_not_found");
    }

    console.log("AUTH STEP 2: Signing key matched.");

    // Import public key.
    const publicKey = await importJWK(
      signingKey,
      algorithm
    );

    // Verify ID-token signature and claims.
    const { payload } = await jwtVerify(
      tokens.id_token,
      publicKey,
      {
        issuer: "https://oauth.telegram.org",
        audience: clientId,
        algorithms: [algorithm],
        clockTolerance: 30
      }
    );

    console.log(
      "AUTH STEP 3: ID token signature verified."
    );

    // Verify nonce.
    if (payload.nonce !== nonceCookie) {
      return await loginFailure("invalid_nonce", returnedState);
    }

    console.log("AUTH STEP 4: Nonce verified.");

    // Extract Telegram account ID.
    const telegramId = String(
      payload.id || payload.sub || ""
    );

    if (!telegramId) {
      return await loginFailure("telegram_user_id_missing");
    }

    console.log("AUTH STEP 5: Telegram ID extracted.", {
      idPresent: true
    });

    // Check approved Telegram accounts.
    const allowedIds = (
      process.env.ALLOWED_TELEGRAM_IDS || ""
    )
      .split(",")
      .map(value => value.trim())
      .filter(Boolean);

    if (!allowedIds.includes(telegramId)) {
      return await loginFailure("account_not_approved", returnedState);
    }

    console.log("AUTH STEP 6: Account approved.");

    // Validate session signing secret.
    const sessionSecret =
      process.env.SESSION_SECRET;

    if (
      !sessionSecret ||
      Buffer.byteLength(sessionSecret, "utf8") < 32
    ) {
      console.error(
        "SESSION_SECRET must be at least 32 bytes."
      );

      return await loginFailure("session_configuration_error", returnedState);
    }

    // Create signed 12-hour session.
    const key = new TextEncoder().encode(
      sessionSecret
    );

    const session = await new SignJWT({
      tgId: telegramId,
      name: String(payload.name || ""),
      username: String(
        payload.preferred_username || ""
      )
    })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuer("upsc-study-group")
      .setAudience("upsc-study-group")
      .setIssuedAt()
      .setExpirationTime("12h")
      .sign(key);

    console.log("AUTH STEP 7: Session created.");

    // Set session cookie and redirect to dashboard.
    const headers = new Headers({
      Location: "/",
      "Cache-Control": "no-store"
    });

    clearAuthCookies(headers, returnedState);

    headers.append(
      "Set-Cookie",
      `study_session=${encodeURIComponent(session)}; ${COOKIE_OPTIONS}; Max-Age=43200`
    );

    return new Response(null, {
      status: 302,
      headers
    });

  } catch (e) {
    console.error("Telegram callback error:", {
      name: e?.name,
      message: e?.message,
      stack: e?.stack
    });
    await sendLoginBotAlert("Unexpected login callback error", `${e?.name || "Error"}: ${e?.message || "Unknown error"}`);

    return new Response(
      "Telegram login verification failed.",
      {
        status: 500,
        headers: {
          "Cache-Control": "no-store"
        }
      }
    );
  }
}
