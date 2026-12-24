import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { validateCsatSet } from '../netlify/functions/_gemini-csat.mjs';

const html=await readFile(new URL('../public/index.html',import.meta.url),'utf8');
const api=await readFile(new URL('../netlify/functions/api.mjs',import.meta.url),'utf8');
const backend=await readFile(new URL('../backend/apps-script/Google_Apps_Script_Backend.gs',import.meta.url),'utf8');
const scheduler=await readFile(new URL('../netlify/functions/gemini-daily-csat-scheduler.mjs',import.meta.url),'utf8');
const gsScheduler=await readFile(new URL('../netlify/functions/gemini-daily-mcq-scheduler.mjs',import.meta.url),'utf8');
const netlify=await readFile(new URL('../netlify.toml',import.meta.url),'utf8');

assert.match(backend,/GEMINI_CSAT_POOL/);
assert.match(backend,/GEMINI_CSAT_CLAIMS/);
assert.match(backend,/function getGeminiCsatPool_/);
assert.match(backend,/function saveGeminiCsatPool_/);
assert.match(backend,/function readDailyCsatBatch_/);
assert.match(backend,/GEMINI_CSAT_NEXT_RETRY_/);
assert.match(backend,/sections\["Passage Comprehension"\]===2&&sections\["Logical Reasoning"\]===5&&sections\["Quantitative Aptitude"\]===3/);
assert.match(backend,/geminiCsatWordCount_\(c\.currentAffairsConcept\)<180/);
assert.match(backend,/geminiCsatWordCount_\(p\.text\)<180\|\|geminiCsatWordCount_\(p\.text\)>260/);
assert.match(api,/appsScript\("readDailyCsatBatch"/);
assert.match(api,/readDailyCsatBatch/);
assert.match(scheduler,/generateDailyCsatSet\(/);
assert.match(scheduler,/GEMINI_RATE_LIMITED/);
assert.match(scheduler,/getGeminiCsatRetryState/);
assert.match(scheduler,/saveGeminiCsatRetryState/);
assert.match(scheduler,/sharedConcept:pool\.sharedConcept/);
assert.match(await readFile(new URL('../netlify/functions/_gemini-csat.mjs',import.meta.url),'utf8'),/Reuse this exact daily concept title and note/);
assert.match(gsScheduler,/routed_to_csat_bank/);
assert.match(netlify,/\[functions\."gemini-daily-csat-scheduler"\]/);
assert.match(html,/getDailyCsatConceptBatch/);
assert.match(html,/Load next 10-question CSAT set/);
assert.match(html,/dailyCsatClaimScope/);
assert.match(html,/dailyCsatSaved/);
assert.match(html,/bankId:dailyCsatChallenge\.bankId/);
assert.match(html,/dailyCsatSaved=true/);
assert.match(html,/subject:dailyCsatChallenge\.subject/);

const question=(section,i,extra={})=>({id:`csat-${i+1}`,section,stem:`${section} question ${i+1}?`,options:['A','B','C','D'],correctIndex:i%4,explanation:'Reasoned explanation.',...extra});
const valid={conceptTitle:'Public policy and data literacy',currentAffairsConcept:('A current-affairs concept note discusses governance, evidence, public finance, accountability and the interpretation of data for civil services and CSAT preparation. '.repeat(24)),passages:[0,1].map(i=>({text:(i?'A distinct passage about climate adaptation and local resilience. ':'A passage about public finance and accountability. ')+('This passage provides enough context, evidence, analysis and argument for a comprehension question. It explains the relevant institutions, the role of public policy, and how readers can distinguish evidence from assumptions in a complex issue. '.repeat(7)),question:question('Passage Comprehension',i,{passageIndex:i})})),questions:[...Array.from({length:5},(_,i)=>question('Logical Reasoning',i+2)),...Array.from({length:3},(_,i)=>question('Quantitative Aptitude',i+7))]};
const normalized=validateCsatSet(valid);
assert.equal(normalized.questions.length,10);
assert.ok(normalized.passages.every(p => { const n=(p.text.match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g)||[]).length; return n>=180&&n<=260; }));
assert.throws(()=>validateCsatSet({...valid,passages:valid.passages.map((p,i)=>i===0?{...p,text:'A short passage with too few words.'}:p)}),/180–260 words/);
assert.throws(()=>validateCsatSet({...valid,currentAffairsConcept:'Too few words in this concept note.'}),/at least 180 words/);
assert.equal(normalized.questions.filter(q=>q.section==='Passage Comprehension').length,2);
assert.equal(normalized.questions.filter(q=>q.section==='Logical Reasoning').length,5);
assert.equal(normalized.questions.filter(q=>q.section==='Quantitative Aptitude').length,3);
console.log('Shared CSAT bank, 4×10 generation, 10-question delivery, per-student claims, planner routing and quota backoff checks passed.');

// A quota response must stop model hopping and hand control to the scheduled backoff.
import { generateDailyCsatSet } from '../netlify/functions/_gemini-csat.mjs';
const originalFetch=globalThis.fetch;let fetchCalls=0;
globalThis.fetch=async()=>{fetchCalls++;return new Response(JSON.stringify({error:{message:'Quota exceeded'}}),{status:429,headers:{'content-type':'application/json','retry-after':'120'}});};
try{
  await assert.rejects(()=>generateDailyCsatSet('test-key','gemini-primary',{date:'2026-12-24',subject:'CSAT MCQ Concept',focus:'Current affairs'}),error=>error.code==='GEMINI_RATE_LIMITED'&&error.retryAfterMs===120000);
  assert.equal(fetchCalls,1,'A 429 must not immediately retry other models from the same quota pool.');
}finally{globalThis.fetch=originalFetch;}
console.log('Gemini HTTP 429 retry-after handling passed without model-hopping.');
