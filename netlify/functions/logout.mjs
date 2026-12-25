import { adapt } from "./_compat.mjs";
async function handler() {
  return {statusCode:200,headers:{"Content-Type":"application/json","Cache-Control":"no-store"},multiValueHeaders:{"Set-Cookie":["study_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0"]},body:JSON.stringify({ok:true})};
}
export default adapt(handler);
