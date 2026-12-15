
import { randomBytes, createHash } from "node:crypto";

const b64u = (b) => Buffer.from(b).toString("base64url");

const cookie = (name, value) =>
  `${name}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`;

export default async function handler() {
  try {
    const client = process.env.TELEGRAM_OIDC_CLIENT_ID;
    const redirect = process.env.TELEGRAM_REDIRECT_URI;

    if (!client || !redirect) {
      return new Response(
        "Telegram OIDC environment variables are missing.",
        { status: 500 }
      );
    }

    const state = b64u(randomBytes(32));
    const verifier = b64u(randomBytes(48));
    const nonce = b64u(randomBytes(24));

    const challenge = b64u(
      createHash("sha256").update(verifier).digest()
    );

    const url = new URL("https://oauth.telegram.org/auth");

    const params = {
      client_id: client,
      redirect_uri: redirect,
      response_type: "code",
      scope: "openid profile",
      state,
      nonce,
      code_challenge: challenge,
      code_challenge_method: "S256"
    };

    for (const [key, value] of Object.entries(params)) {
      url.searchParams.set(key, value);
    }

    const headers = new Headers({
      "Location": url.toString(),
      "Cache-Control": "no-store"
    });

    headers.append("Set-Cookie", cookie("tg_state", state));
    headers.append("Set-Cookie", cookie("tg_verifier", verifier));
    headers.append("Set-Cookie", cookie("tg_nonce", nonce));

    return new Response(null, {
      status: 302,
      headers
    });

  } catch (error) {
    console.error("Telegram auth-start error:", error);

    return new Response("Unable to start Telegram login.", {
      status: 500
    });
  }
}
