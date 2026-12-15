
import {
  createRemoteJWKSet,
  jwtVerify,
  SignJWT
} from "jose";

const JWKS = createRemoteJWKSet(
  new URL("https://oauth.telegram.org/.well-known/jwks.json")
);

const COOKIE_OPTIONS =
  "Path=/; HttpOnly; Secure; SameSite=Lax";

const AUTH_COOKIES = ["tg_state", "tg_verifier", "tg_nonce"];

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

function clearAuthCookies(headers) {
  for (const name of AUTH_COOKIES) {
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

function loginFailure(message) {
  const response = redirect(
    `/?login_error=${encodeURIComponent(message)}`
  );

  clearAuthCookies(response.headers);
  return response;
}

export default async function handler(request) {
  try {
    const url = new URL(request.url);
    const query = url.searchParams;
    const cookies = readCookies(request);

    if (query.has("error")) {
      return loginFailure("telegram_authorization_denied");
    }

    const code = query.get("code");
    const returnedState = query.get("state");

    if (
      !code ||
      !returnedState ||
      !cookies.tg_state ||
      returnedState !== cookies.tg_state ||
      !cookies.tg_verifier ||
      !cookies.tg_nonce
    ) {
      return loginFailure("invalid_state");
    }

    const clientId = process.env.TELEGRAM_OIDC_CLIENT_ID;
    const clientSecret = process.env.TELEGRAM_OIDC_CLIENT_SECRET;
    const redirectUri = process.env.TELEGRAM_REDIRECT_URI;

    if (!clientId || !clientSecret || !redirectUri) {
      console.error("Telegram OIDC configuration is incomplete.");
      return loginFailure("oidc_configuration_error");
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
      code_verifier: cookies.tg_verifier
    });

    const tokenResponse = await fetch(
      "https://oauth.telegram.org/token",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Authorization: `Basic ${basicAuth}`
        },
        body: form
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
        description: tokens.error_description || "No description"
      });

      return loginFailure("token_exchange_failed");
    }

    // Diagnose Telegram's JWKS endpoint from Netlify.
const jwksResponse = await fetch(
  "https://oauth.telegram.org/.well-known/jwks.json",
  {
    headers: {
      Accept: "application/json"
    }
  }
);

const jwksText = await jwksResponse.text();

console.log("Telegram JWKS diagnostic:", {
  status: jwksResponse.status,
  contentType: jwksResponse.headers.get("content-type"),
  bodyStart: jwksText.slice(0, 150)
});

// Verify Telegram's signed ID token.
const { payload } = await jwtVerify(
  tokens.id_token,
  JWKS,
  {
    issuer: "https://oauth.telegram.org",
    audience: clientId,
    clockTolerance: 30
  }
);

    if (payload.nonce !== cookies.tg_nonce) {
      return loginFailure("invalid_nonce");
    }

    const telegramId = String(payload.id || payload.sub || "");

    if (!telegramId) {
      return loginFailure("telegram_user_id_missing");
    }

    // Enforce the two approved Telegram accounts.
    const allowedIds = (
      process.env.ALLOWED_TELEGRAM_IDS || ""
    )
      .split(",")
      .map(value => value.trim())
      .filter(Boolean);

    if (!allowedIds.includes(telegramId)) {
      return loginFailure("account_not_approved");
    }

    const sessionSecret = process.env.SESSION_SECRET;

    if (
      !sessionSecret ||
      Buffer.byteLength(sessionSecret, "utf8") < 32
    ) {
      console.error("SESSION_SECRET must be at least 32 bytes.");
      return loginFailure("session_configuration_error");
    }

    // Create a signed 12-hour session.
    const key = new TextEncoder().encode(sessionSecret);

    const session = await new SignJWT({
      tgId: telegramId,
      name: String(payload.name || ""),
      username: String(payload.preferred_username || "")
    })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuer("upsc-study-group")
      .setAudience("upsc-study-group")
      .setIssuedAt()
      .setExpirationTime("12h")
      .sign(key);

    const headers = new Headers({
      Location: "/",
      "Cache-Control": "no-store"
    });

    clearAuthCookies(headers);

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

    return new Response("Telegram login verification failed.", {
      status: 500,
      headers: { "Cache-Control": "no-store" }
    });
  }
}
