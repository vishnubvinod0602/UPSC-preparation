import { adapt } from "./_compat.mjs";
import { createRemoteJWKSet, jwtVerify, SignJWT } from "jose";
const JWKS=createRemoteJWKSet(new URL("https://oauth.telegram.org/.well-known/jwks.json"));
function cookies(h=""){return Object.fromEntries(h.split(";").map(x=>x.trim()).filter(Boolean).map(x=>{const i=x.indexOf("=");return [x.slice(0,i),decodeURIComponent(x.slice(i+1))]}));}
const clear=["tg_state","tg_verifier","tg_nonce"].map(n=>`${n}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);
const fail=(msg)=>({statusCode:302,headers:{"Location":"/?login_error="+encodeURIComponent(msg),"Cache-Control":"no-store"},multiValueHeaders:{"Set-Cookie":clear},body:""});
async function handler(event) {
 try {
  const q=new URL(event.rawUrl).searchParams, c=cookies(event.headers.cookie||"");
  if(q.get("error")) return fail(q.get("error"));
  if(!q.get("code")||!q.get("state")||!c.tg_state||q.get("state")!==c.tg_state||!c.tg_verifier||!c.tg_nonce) return fail("invalid_state");
  const client=process.env.TELEGRAM_OIDC_CLIENT_ID, secret=process.env.TELEGRAM_OIDC_CLIENT_SECRET, redirect=process.env.TELEGRAM_REDIRECT_URI;
  const basic=Buffer.from(`${client}:${secret}`).toString("base64");
  const form=new URLSearchParams({grant_type:"authorization_code",code:q.get("code"),redirect_uri:redirect,client_id:client,code_verifier:c.tg_verifier});
  const tokenRes=await fetch("https://oauth.telegram.org/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded","Authorization":`Basic ${basic}`},body:form});
  const tokens=await tokenRes.json(); if(!tokenRes.ok||!tokens.id_token) throw new Error("token_exchange_failed");
  const {payload}=await jwtVerify(tokens.id_token,JWKS,{issuer:"https://oauth.telegram.org",audience:client,clockTolerance:30});
  if(payload.nonce!==c.tg_nonce) throw new Error("invalid_nonce");
  const id=String(payload.id||payload.sub||"");
  const allow=(process.env.ALLOWED_TELEGRAM_IDS||"").split(",").map(x=>x.trim()).filter(Boolean);
  if(!id||!allow.includes(id)) throw new Error("account_not_approved");
  if(!process.env.SESSION_SECRET || Buffer.byteLength(process.env.SESSION_SECRET)<32) throw new Error("SESSION_SECRET_must_be_at_least_32_bytes");
  const secretKey=new TextEncoder().encode(process.env.SESSION_SECRET);
  const session=await new SignJWT({tgId:id,name:String(payload.name||""),username:String(payload.preferred_username||"")})
   .setProtectedHeader({alg:"HS256"}).setIssuer("upsc-study-group").setAudience("upsc-study-group")
   .setIssuedAt().setExpirationTime("12h").sign(secretKey);
  const sessionCookie=`study_session=${encodeURIComponent(session)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=43200`;
  return {statusCode:302,headers:{"Location":"/","Cache-Control":"no-store"},multiValueHeaders:{"Set-Cookie":[...clear,sessionCookie]},body:""};
 } catch(e){return fail(e.message||"login_failed");}
}

export default adapt(handler);
