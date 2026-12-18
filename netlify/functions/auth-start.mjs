
import { randomBytes, createHash } from "node:crypto";

const base64url = (buffer) =>
  Buffer.from(buffer).toString("base64url");

const makeCookie = (name, value) =>
  `${name}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`;

export default async function handler() {
  try {
    const clientId = process.env.TELEGRAM_OIDC_CLIENT_ID;
    const redirectUri = process.env.TELEGRAM_REDIRECT_URI;
    let parsedRedirect;
    try { parsedRedirect = new URL(redirectUri); } catch { parsedRedirect = null; }

    if (!clientId || !redirectUri || !parsedRedirect || parsedRedirect.protocol !== "https:") {
      console.error("Missing Telegram OIDC environment variables.");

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

    return new Response(
      "Unable to start Telegram login.",
      { status: 500 }
    );
  }
}
