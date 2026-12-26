import assert from "node:assert/strict";
import { getGeminiApiKeys, withGeminiApiKey } from "../netlify/functions/_gemini-api-keys.mjs";

assert.deepEqual(getGeminiApiKeys({GEMINI_API_KEY:"primary",GEMINI_API_KEY_BACKUP:"backup"}),["primary","backup"]);
assert.deepEqual(getGeminiApiKeys({GEMINI_API_KEY:"same",GEMINI_API_KEY_BACKUP:"same",GEMINI_API_KEYS:"third, fourth"}),["same","third","fourth"]);
assert.deepEqual(getGeminiApiKeys({GEMINI_API_KEY:"YOUR_KEY",GEMINI_API_KEY_BACKUP:""}),[]);
let calls=[];
const success=await withGeminiApiKey(async key=>{calls.push(key);if(key==="primary")throw Object.assign(new Error("API key not valid"),{status:400});return {questions:[1,2,3]};},{keys:["primary","backup"]});
assert.deepEqual(calls,["primary","backup"]);
assert.equal(success.keySlot,"backup");
assert.deepEqual(success.value,{questions:[1,2,3]});
calls=[];
await assert.rejects(()=>withGeminiApiKey(async key=>{calls.push(key);throw Object.assign(new Error("quota exceeded"),{status:429});},{keys:["one","two"]}),/failed after trying 2 configured API keys/);
assert.deepEqual(calls,["one","two"]);
calls=[];
await assert.rejects(()=>withGeminiApiKey(async key=>{calls.push(key);throw new Error("invalid generated schema");},{keys:["one","two"]}),/invalid generated schema/);
assert.deepEqual(calls,["one"]);
console.log("Gemini primary/backup key rotation tests passed.");
