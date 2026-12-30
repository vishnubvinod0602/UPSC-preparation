import fs from "node:fs";
import assert from "node:assert/strict";
import {getGeminiApiKeys,withGeminiApiKey} from "../netlify/functions/_gemini-api-keys.mjs";
const mcq=fs.readFileSync("netlify/functions/_gemini-mcq.mjs","utf8");
const validator=fs.readFileSync("scripts/validate-build.mjs","utf8");
assert.match(mcq,/GENERATION_BUDGET_MS = 60000/);
assert.match(mcq,/REQUEST_TIMEOUT_MS = 58000/);
assert.match(validator,/GEMINI_API_KEYS/);
const keys=getGeminiApiKeys({GEMINI_API_KEY:"p",GEMINI_API_KEY_BACKUP:"b1",GEMINI_API_KEYS:"b2,b3\nb4"});
assert.deepEqual(keys,["p","b1","b2","b3","b4"]);
const attempts=[];
const result=await withGeminiApiKey(async key=>{attempts.push(key);if(key!=="b4")throw Object.assign(new Error("rate limit"),{status:429});return "ok";},{keys});
assert.equal(result.value,"ok");
assert.deepEqual(attempts,keys);
console.log("v312 60-second Gemini generation window and multiple backup-key tests passed");
// Every backup key receives a bounded slice of one shared 60-second wall-clock
// budget; a slow first key must not consume the time reserved for later keys.
const sharedDeadline=Date.now()+60000;
const observedDeadlines=[];
await assert.rejects(()=>withGeminiApiKey(async (_key,_index,deadline)=>{
  observedDeadlines.push(deadline);
  throw Object.assign(new Error("temporary provider failure"),{status:503});
},{keys:["primary","backup"],deadline:sharedDeadline,budgetMs:60000}),/failed after trying 2 independent AI Studio account/);
assert.equal(observedDeadlines.length,2);
assert.ok(observedDeadlines[0] < sharedDeadline, "first account must receive a bounded deadline");
assert.ok(observedDeadlines[1] <= sharedDeadline, "backup must remain inside shared deadline");
assert.ok(observedDeadlines[1] > Date.now(), "backup must retain time to be attempted");
let expiredAttempts=0;
await assert.rejects(()=>withGeminiApiKey(async()=>{expiredAttempts++;return "unexpected";},{keys:["primary","backup"],deadline:Date.now()-1,budgetMs:60000}),/shared 60-second deadline/);
assert.equal(expiredAttempts,0);
