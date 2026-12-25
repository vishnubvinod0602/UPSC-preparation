import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { validateCsatSet, validateCsatMiniSet } from '../netlify/functions/_gemini-csat.mjs';
import { validateCsatBankStorageContract } from '../netlify/functions/_csat-bank-contract.mjs';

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
assert.match(backend,/expected=mini\?\{logical:1,quant:1,decision:0\}:\{logical:2,quant:2,decision:2\}/,'Server validator must enforce distinct full and mini CSAT distributions.');
assert.match(backend,/geminiCsatWordCount_\(c\.currentAffairsConcept\)<180/);
assert.match(backend,/geminiCsatWordCount_\(p\.text\)<180\|\|geminiCsatWordCount_\(p\.text\)>260/);
assert.match(api,/appsScript\("readDailyCsatBatch"/);
assert.match(api,/appsScript\("getTelegramDailyPlan", \[date\], user\)/,'CSAT API must resolve the authoritative planner row on the server.');
assert.match(api,/bankMode:csatBankMode\(plan\)/,'CSAT mode must be derived from the authoritative planner subject, not the client miniMode flag.');
assert.doesNotMatch(api,/bankMode:request\.miniMode/,'Client-provided miniMode must never control the bank mode.');
assert.match(api,/readDailyCsatBatch/);
assert.match(scheduler,/generateDailyCsatSet\(/);
assert.match(scheduler,/generateDailyCsatSet\(process\.env\.GEMINI_CSAT_API_KEY,csatModel/,"CSAT generation must use the dedicated CSAT key and model.");
assert.doesNotMatch(scheduler,/generateDailyCsatSet\(process\.env\.GEMINI_API_KEY/,"CSAT generation must never fall back to the GS API key.");
assert.match(scheduler,/const csatModel=String\(process\.env\.GEMINI_CSAT_MODEL\|\|""\)\.trim\(\)/,"CSAT must read its own model setting.");
assert.match(scheduler,/generateDailyCsatSet\(process\.env\.GEMINI_CSAT_API_KEY,csatModel/,"CSAT generation must use the dedicated CSAT model.");
assert.doesNotMatch(scheduler,/GEMINI_CSAT_MODEL\|\|process\.env\.GEMINI_MODEL/,"CSAT must never fall back to the GS model.");
assert.match(scheduler,/GEMINI_RATE_LIMITED/);
assert.match(scheduler,/count:count\*\(fullMode\?10:4\)/,'Mini retry progress must report delivered four-question units, not ten-question sets.');
assert.match(scheduler,/getGeminiCsatRetryState/);
assert.match(scheduler,/saveGeminiCsatRetryState/);
assert.match(scheduler,/sharedConcept:pool\.sharedConcept/);
const csatGenerator=await readFile(new URL('../netlify/functions/_gemini-csat.mjs',import.meta.url),'utf8');
assert.match(csatGenerator,/Reuse this exact daily concept title and note/);
assert.match(csatGenerator,/validateCsatPibGrounding/,'CSAT current-affairs concept note must be grounded to PIB source segments.');
assert.match(csatGenerator,/reading-comprehension passages are independent UPSC-level practice material and are exempt from PIB sourcing/,'CSAT passages must not require PIB sources.');
assert.match(gsScheduler,/fetchPibCurrentAffairs/,'CSAT planner days must build the GS current-affairs bank from PIB sources.');
assert.match(gsScheduler,/isCsatPlan=isCsatPlannerDay\(plan\)/, 'GS routing must use the explicit planner subject classifier.');
assert.match(scheduler,/const fullMode=isCsatPlan\(plan\);const bankMode=fullMode\?"full":"mini"/, 'Non-CSAT days must create only the dedicated mini bank.');
assert.match(backend,/bankMode=String\(c\.bankMode\|\|"full"\)==="mini"\?"mini":"full"/, 'Full and mini CSAT pools must have separate keys.');
assert.match(backend,/required=miniMode\?1:4/, 'Mini bank must require one shared challenge, not four 10-question sets.');
assert.match(gsScheduler,/if\(isCsatPlan\)/,'PIB-only current affairs must be limited to CSAT planner days.');
assert.doesNotMatch(gsScheduler,/gs_bank_skipped/,'GS bank must not be skipped on CSAT planner days.');
assert.match(netlify,/\[functions\."gemini-daily-csat-scheduler"\]/);
assert.match(html,/getDailyCsatConceptBatch/);
assert.match(html,/Load next 10-question CSAT set/);
assert.match(html,/dailyCsatClaimScope/);
assert.match(html,/dailyCsatSaved/);
assert.match(html,/bankId:dailyCsatChallenge\.bankId/);
assert.match(html,/dailyCsatSaved=true/);
assert.match(html,/subject:dailyCsatChallenge\.subject/);

const question=(section,i,extra={})=>({id:`csat-${i+1}`,section,stem:`${section} question ${i+1}?`,options:['A','B','C','D'],correctIndex:i%4,explanation:'Reasoned explanation.',...extra});
const valid={conceptTitle:'Public policy and data literacy',sources:[{title:'PIB release',url:'https://pib.gov.in/example'}],currentAffairsConcept:('A current-affairs concept note discusses governance, evidence, public finance, accountability and the interpretation of data for civil services and CSAT preparation. '.repeat(24)),passages:[0,1].map(i=>({text:(i?'A distinct passage about climate adaptation and local resilience. ':'A passage about public finance and accountability. ')+('This passage provides enough context, evidence, analysis and argument for a comprehension question. It explains the relevant institutions, the role of public policy, and how readers can distinguish evidence from assumptions in a complex issue. '.repeat(7)),questions:[0,1].map(j=>question('Passage Comprehension',i*2+j,{passageIndex:i}))})),questions:[...Array.from({length:2},(_,i)=>question('Logical Reasoning',i+4)),...Array.from({length:2},(_,i)=>question('Quantitative Aptitude',i+6)),...Array.from({length:2},(_,i)=>question('Decision Making',i+8))]};
const normalized={...validateCsatSet(valid),sources:valid.sources};
assert.equal(normalized.questions.length,10);
assert.equal(normalized.bankMode,'full');
assert.deepEqual(validateCsatBankStorageContract(normalized,'full'),{valid:true,bankMode:'full',questionCount:10});
assert.ok(normalized.passages.every(p => { const n=(p.text.match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g)||[]).length; return n>=180&&n<=260; }));
assert.throws(()=>validateCsatSet({...valid,passages:valid.passages.map((p,i)=>i===0?{...p,text:'A short passage with too few words.'}:p)}),/180–260 words/);
assert.throws(()=>validateCsatSet({...valid,currentAffairsConcept:'Too few words in this concept note.'}),/at least 180 words/);
assert.equal(normalized.questions.filter(q=>q.section==='Passage Comprehension').length,4);
assert.equal(normalized.questions.filter(q=>q.section==='Logical Reasoning').length,2);
assert.equal(normalized.questions.filter(q=>q.section==='Quantitative Aptitude').length,2);
assert.equal(normalized.questions.filter(q=>q.section==='Decision Making').length,2);
const miniValid={conceptTitle:'Reading and reasoning',currentAffairsConcept:valid.currentAffairsConcept,passages:[0,1].map(i=>({text:valid.passages[i].text,questions:[question('Passage Comprehension',i,{passageIndex:i})]})),questions:[question('Logical Reasoning',2),question('Quantitative Aptitude',3)]};
const miniNormalized={...validateCsatMiniSet(miniValid),sources:valid.sources};
assert.equal(miniNormalized.questions.length,4);
assert.equal(miniNormalized.bankMode,'mini');
assert.deepEqual(validateCsatBankStorageContract(miniNormalized,'mini'),{valid:true,bankMode:'mini',questionCount:4});
assert.equal(miniNormalized.passages.reduce((n,p)=>n+p.questions.length,0),2);
assert.equal(miniNormalized.questions.filter(q=>q.section==='Logical Reasoning').length,1);
assert.equal(miniNormalized.questions.filter(q=>q.section==='Quantitative Aptitude').length,1);
assert.throws(()=>validateCsatBankStorageContract(miniNormalized,'full'),/bankMode does not match/);

// Execute the exact Apps Script storage validator against the generator's normalized output.
// This closes the former test gap between Netlify generation and Apps Script persistence.
const validatorStart = backend.indexOf("function geminiCsatChallengeIsValid_(");
const validatorEnd = backend.indexOf("\nfunction getGeminiCsatRetryState_", validatorStart);
assert.ok(validatorStart >= 0 && validatorEnd > validatorStart, "Apps Script CSAT validator must be present.");
const validatorSource = backend.slice(validatorStart, validatorEnd);
const appsScriptCsatValidator = new Function(
  "geminiCsatWordCount_",
  `${validatorSource}; return geminiCsatChallengeIsValid_;`
)(value => (String(value || "").match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g) || []).length);
assert.equal(appsScriptCsatValidator(normalized, false), true, "Apps Script must accept the actual full-bank generator output.");
assert.equal(appsScriptCsatValidator(miniNormalized, true), true, "Apps Script must accept the actual mini-bank generator output.");
assert.equal(appsScriptCsatValidator(normalized, true), false, "Apps Script must reject full-bank output in mini mode.");
assert.equal(appsScriptCsatValidator(miniNormalized, false), false, "Apps Script must reject mini-bank output in full mode.");
assert.equal(appsScriptCsatValidator({...normalized,sources:[{title:"External source",url:"https://example.com/not-pib"}]}, false), false, "Apps Script must reject non-PIB source references.");
const legacyFull = {...normalized, questions: normalized.questions.filter(q => q.section !== "Passage Comprehension")};
assert.equal(appsScriptCsatValidator(legacyFull, false), true, "Legacy partitioned full-bank records remain readable.");
const legacyMini = {...miniNormalized, questions: miniNormalized.questions.filter(q => q.section !== "Passage Comprehension")};
assert.equal(appsScriptCsatValidator(legacyMini, true), true, "Legacy partitioned mini-bank records remain readable.");

assert.throws(()=>validateCsatMiniSet({...miniValid,questions:[...miniValid.questions,question('Decision Making',4)]}),/four-question/);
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

// CSAT current-affairs concept notes use PIB grounding only; comprehension
// passages are independent practice content and are exempt from PIB sourcing.
const originalFetchForPib=globalThis.fetch;
let csatPrompt='';
globalThis.fetch=async(_url,options)=>{
  const body=JSON.parse(options.body);csatPrompt=body.contents[0].parts[0].text;
  return new Response(JSON.stringify({candidates:[{content:{parts:[{text:JSON.stringify({conceptTitle:'Test',currentAffairsConcept:'x'.repeat(200),passages:[],questions:[],sources:[]})}]},groundingMetadata:{groundingChunks:[{web:{uri:'https://example.com/news',title:'Non-PIB source'}}]}}]}),{status:200,headers:{'content-type':'application/json'}});
};
try{
  await assert.rejects(()=>generateDailyCsatSet('test-key','gemini-primary',{date:'2026-12-25',subject:'Polity',focus:'Public policy',bankMode:'mini'}),/no official PIB grounding sources/);
  assert.match(csatPrompt,/ONLY official Press Information Bureau releases/);
}finally{globalThis.fetch=originalFetchForPib;}
console.log('CSAT current-affairs grounding rejects non-PIB sources and enforces PIB-only concept sourcing.');

// The current-affairs concept note must have grounding support linked to an
// exact PIB source. Passage text must not require PIB grounding.
import { validateCsatPibGrounding } from '../netlify/functions/_gemini-csat.mjs';
const groundedSource={title:'Official PIB release on public policy',url:'https://www.pib.gov.in/PressReleasePage.aspx?PRID=990001'};
const groundedText={conceptTitle:'Evidence and public policy',currentAffairsConcept:'A grounded current affairs concept note about public administration, accountability, institutional design, evidence and policy implementation.',passages:[{text:'A grounded passage describing public policy evidence and institutional accountability.'},{text:'A second grounded passage describing programme implementation and public finance.'}],sources:[groundedSource]};
const groundedOutput=JSON.stringify(groundedText);
const conceptEncoded=JSON.stringify(groundedText.currentAffairsConcept),conceptStart=groundedOutput.indexOf(conceptEncoded);
const groundedSegments=[{segment:{startIndex:conceptStart,endIndex:conceptStart+conceptEncoded.length},groundingChunkIndices:[0]}];
assert.equal(validateCsatPibGrounding(groundedOutput,groundedText,{groundingChunks:[{web:{uri:groundedSource.url,title:groundedSource.title}}],groundingSupports:groundedSegments}),true);
assert.equal(validateCsatPibGrounding(groundedOutput,groundedText,{groundingChunks:[{web:{uri:groundedSource.url,title:groundedSource.title}}],groundingSupports:groundedSegments}),true,'Passages must validate without PIB grounding segments.');
const unsupportedConcept={...groundedText,currentAffairsConcept:'Unsupported concept note',sources:[groundedSource]};
assert.throws(()=>validateCsatPibGrounding(JSON.stringify(unsupportedConcept),unsupportedConcept,{groundingChunks:[{web:{uri:groundedSource.url,title:groundedSource.title}}],groundingSupports:[]}),/concept note has no Gemini grounding support/);
assert.throws(()=>validateCsatPibGrounding(groundedOutput,{...groundedText,sources:[{...groundedSource,url:'https://example.com/fake'}]},{groundingChunks:[{web:{uri:groundedSource.url,title:groundedSource.title}}],groundingSupports:groundedSegments}),/exactly match official PIB URLs/);
console.log('CSAT PIB concept-note grounding and PIB-independent passage tests passed.');
