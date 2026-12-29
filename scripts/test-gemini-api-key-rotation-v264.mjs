import assert from "node:assert/strict";
import { getGeminiApiKeys, withGeminiApiKey } from "../netlify/functions/_gemini-api-keys.mjs";

assert.deepEqual(getGeminiApiKeys({GEMINI_API_KEY:"primary",GEMINI_API_KEY_BACKUP:"backup"}),["primary","backup"]);
assert.deepEqual(getGeminiApiKeys({GEMINI_API_KEY:"same",GEMINI_API_KEY_BACKUP:"same",GEMINI_API_KEYS:"third, fourth"}),["same","third","fourth"]);
assert.deepEqual(getGeminiApiKeys({GEMINI_API_KEY:"YOUR_KEY",GEMINI_API_KEY_BACKUP:""}),[]);
let calls=[];
const success=await withGeminiApiKey(async key=>{calls.push(key);if(key==="primary")throw Object.assign(new Error("API key not valid"),{status:400});return {questions:[1,2,3]};},{keys:["primary","backup"]});
assert.deepEqual(calls,["primary","backup"]);
assert.equal(success.keySlot,"backup-1");
assert.deepEqual(success.value,{questions:[1,2,3]});
calls=[];
await assert.rejects(()=>withGeminiApiKey(async key=>{calls.push(key);throw Object.assign(new Error("quota exceeded"),{status:429});},{keys:["one","two"]}),/failed after trying 2 independent AI Studio account/);
assert.deepEqual(calls,["one","two"]);
calls=[];
await assert.rejects(()=>withGeminiApiKey(async key=>{calls.push(key);throw new Error("invalid generated schema");},{keys:["one","two"]}),/invalid generated schema/);
assert.deepEqual(calls,["one"]);
console.log("Gemini primary/backup key rotation tests passed.");


const manyKeys=getGeminiApiKeys({GEMINI_API_KEY:"p",GEMINI_API_KEY_BACKUP:"b1",GEMINI_API_KEYS:"b2,b3\nb4,b5"});
assert.deepEqual(manyKeys,["p","b1","b2","b3","b4","b5"]);
const attempted=[];
const manyResult=await withGeminiApiKey(async key=>{attempted.push(key);if(key!=="b5")throw Object.assign(new Error("quota exceeded"),{status:429});return "ok";},{keys:manyKeys});
assert.equal(manyResult.value,"ok");
assert.equal(manyResult.keySlot,"backup-5");
assert.equal(manyResult.accountLabel,"AI Studio account 6");
assert.equal(manyResult.attempts,6);
assert.deepEqual(attempted,["p","b1","b2","b3","b4","b5"]);
console.log("Multiple ordered Gemini backup keys rotation passed");

const accountEntries = (await import("../netlify/functions/_gemini-api-keys.mjs")).getGeminiApiKeyEntries({
  GEMINI_API_KEY:"accountA", GEMINI_API_KEY_BACKUP:"accountB",
  GEMINI_API_KEYS:"accountC,accountD,accountE,accountF",
  GEMINI_API_ACCOUNT_LABELS:"Account A,Account B,Account C,Account D,Account E,Account F"
});
assert.equal(accountEntries.length,6);
assert.deepEqual(accountEntries.map(x=>x.accountLabel),["Account A","Account B","Account C","Account D","Account E","Account F"]);
assert.deepEqual(accountEntries.map(x=>x.keySlot),["primary","backup-1","backup-2","backup-3","backup-4","backup-5"]);
assert.ok(accountEntries.every(x=>!Object.keys(x).some(k=>/secret|token/i.test(k))));
console.log("Independent AI Studio account labels and six-account ordered pool passed.");
