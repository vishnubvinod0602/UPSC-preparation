import { adapt } from "./_compat.mjs";
import { randomBytes, createHash } from "node:crypto";
const b64u=b=>Buffer.from(b).toString("base64url");
const cookie=(n,v)=>`${n}=${v}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`;
async function handler(event) {
  const client=process.env.TELEGRAM_OIDC_CLIENT_ID, redirect=process.env.TELEGRAM_REDIRECT_URI;
  if(!client||!redirect) return {statusCode:500,body:"Telegram OIDC is not configured in Netlify environment variables yet."};
  const state=b64u(randomBytes(32)), verifier=b64u(randomBytes(48)), nonce=b64u(randomBytes(24));
  const challenge=b64u(createHash("sha256").update(verifier).digest());
  const u=new URL("https://oauth.telegram.org/auth");
  Object.entries({client_id:client,redirect_uri:redirect,response_type:"code",scope:"openid profile",state,nonce,code_challenge:challenge,code_challenge_method:"S256"}).forEach(([k,v])=>u.searchParams.set(k,v));
  return {statusCode:302,headers:{"Location":u.toString(),"Cache-Control":"no-store"},multiValueHeaders:{"Set-Cookie":[cookie("tg_state",state),cookie("tg_verifier",verifier),cookie("tg_nonce",nonce)]},body:""};
}

export default adapt(handler);
