
import { randomBytes, createHash } from "node:crypto";

const base64url = (buffer) =>
  Buffer.from(buffer).toString("base64url");

const makeCookie = (name, value) =>
  `${name}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`;

export default async function handler() {
  try {
    const clientId = process.env.TELEGRAM_OIDC_CLIENT_ID;
    const redirectUri = process.env.TELEGRAM_REDIRECT_URI;

    if (!clientId || !redirectUri) {
      return new Response(
        "Missing Telegram OIDC configuration.",
        { status: 500 }
      );
    }

    // Your Login Bot's confirmed numeric Client ID
    if (clientId !== "9229092921") {
      console.error("Incorrect Telegram OIDC Client ID configuration.");

      return new Response(
        "Telegram Client ID configuration is incorrect.",
        { status: 500 }
      );
    }

    const state = base64url(randomBytes(32));
    const verifier = base64url(randomBytes(48));
    const nonce = base64url(randomBytes(24));

    const challenge = base64url(
      createHash("sha256")
        .update(verifier)
        .digest()
    );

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

    const headers = new Headers();

    headers.set("Location", authorizationUrl.toString());
    headers.set("Cache-Control", "no-store");

    headers.append("Set-Cookie", makeCookie("tg_state", state));
    headers.append("Set-Cookie", makeCookie("tg_verifier", verifier));
    headers.append("Set-Cookie", makeCookie("tg_nonce", nonce));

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
