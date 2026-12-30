import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { validateCsatSet, validateCsatMiniSet, validateCsatPibGrounding, generateDailyCsatSet } from '../netlify/functions/_gemini-csat.mjs';
import { validateCsatBankStorageContract } from '../netlify/functions/_csat-bank-contract.mjs';
import { setGeminiSdkForTests } from '../netlify/functions/_gemini-sdk.mjs';

const html=await readFile(new URL('../public/index.html',import.meta.url),'utf8');
const api=await readFile(new URL('../netlify/functions/api.mjs',import.meta.url),'utf8');
const backend=await readFile(new URL('../backend/apps-script/Google_Apps_Script_Backend.gs',import.meta.url),'utf8');
const scheduler=await readFile(new URL('../netlify/functions/gemini-daily-csat-scheduler.mjs',import.meta.url),'utf8');
const generator=await readFile(new URL('../netlify/functions/_gemini-csat.mjs',import.meta.url),'utf8');
const netlify=await readFile(new URL('../netlify.toml',import.meta.url),'utf8');

assert.match(backend,/GEMINI_CSAT_POOL/);assert.match(backend,/GEMINI_CSAT_CLAIMS/);
assert.match(backend,/function geminiCsatStudentSet_/,'Apps Script must split the one stored bank into student sets.');
assert.match(backend,/duplicate normalized stems against every earlier CSAT bank/i,'Historical CSAT question stems must be checked before saving.');
assert.match(backend,/required=1/,'The full CSAT pool must be persisted as one bank record.');
assert.match(scheduler,/const requiredSets=1/,'Full CSAT bank must be generated in one scheduled Gemini request.');
assert.doesNotMatch(scheduler,/GEMINI_CSAT_API_KEY/);
assert.match(scheduler,/withGeminiApiKey\(apiKey=>generateDailyCsatSet\(apiKey,csatModel/);
assert.match(scheduler,/getGeminiApiKeyEntries\(\)/);
assert.match(scheduler,/process\.env\.GEMINI_CSAT_MODEL\|\|process\.env\.GEMINI_MODEL/);
assert.match(scheduler,/const csatModel=String\(process\.env\.GEMINI_CSAT_MODEL\|\|process\.env\.GEMINI_MODEL/);
assert.match(api,/appsScript\("readDailyCsatBatch"/);
assert.match(html,/Load next 10-question CSAT set/);
assert.match(html,/dailyCsatClaimScope/);assert.match(netlify,/\[functions\."gemini-daily-csat-scheduler"\]/);
assert.match(generator,/exactly EIGHT distinct reading-comprehension passages/);
assert.match(generator,/exactly EIGHT Logical Reasoning, EIGHT Quantitative Aptitude\/basic numeracy and EIGHT Decision Making/);
assert.match(generator,/maxOutputTokens:30000/);

const question=(section,i,extra={})=>({id:`csat-${i+1}`,section,stem:`${section} question ${i+1} with unique scenario?`,options:['Option A','Option B','Option C','Option D'],correctIndex:i%4,explanation:'The explanation shows the reasoning.',...extra});
const topics=['public finance and accountability','climate adaptation and local resilience','urban planning and transport equity','digital public infrastructure','water governance and federalism','agricultural markets and risk','health systems and resource allocation','education policy and social mobility'];
const passageText=i=>`A passage examines ${topics[i]} and the choices facing public institutions. ${('The passage develops a clear argument using evidence, context, competing explanations and institutional choices. Readers should distinguish the central claim from supporting details, identify assumptions and evaluate the implications of the argument for public policy and social outcomes. '.repeat(5))}`;
const longConcept=('A current-affairs concept note discusses governance, evidence, public finance, accountability and the interpretation of data for civil services and CSAT preparation. '.repeat(24));
const valid={conceptTitle:'Public policy and data literacy',currentAffairsConcept:longConcept,passages:Array.from({length:8},(_,i)=>({text:passageText(i),questions:[0,1].map(j=>question('Passage Comprehension',i*2+j,{passageIndex:i}))})),questions:[...Array.from({length:8},(_,i)=>question('Logical Reasoning',16+i)),...Array.from({length:8},(_,i)=>question('Quantitative Aptitude',24+i)),...Array.from({length:8},(_,i)=>question('Decision Making',32+i))]};
const sources=[{title:'Official PIB release',url:'https://www.pib.gov.in/PressReleasePage.aspx?PRID=990001'}];
const normalized={...validateCsatSet(valid),sources};
assert.equal(normalized.questions.length,40);assert.equal(normalized.passages.length,8);
assert.deepEqual(validateCsatBankStorageContract(normalized,'full'),{valid:true,bankMode:'full',questionCount:40});
for(let set=0;set<4;set++){
  const passageSlice=normalized.passages.slice(set*2,set*2+2).flatMap(p=>p.questions);
  const other=normalized.questions.filter(q=>q.section!=='Passage Comprehension').slice(set*6,set*6+6);
  assert.equal(passageSlice.length+other.length,10);
  for(const section of ['Passage Comprehension','Logical Reasoning','Quantitative Aptitude','Decision Making'])assert.equal([...passageSlice,...other].filter(q=>q.section===section).length,section==='Passage Comprehension'?4:2);
}
assert.throws(()=>validateCsatSet({...valid,questions:valid.questions.map((q,i)=>i===1?{...q,stem:valid.questions[0].stem}:q)}),/distinct question stems/);
assert.throws(()=>validateCsatBankStorageContract({...normalized,questions:normalized.questions.map((q,i)=>i===39?{...q,stem:normalized.questions[0].stem}:q)},'full'),/unique/);

const miniValid={conceptTitle:'Reading and reasoning',currentAffairsConcept:longConcept,passages:[0,1].map(i=>({text:passageText(i),questions:[question('Passage Comprehension',i,{passageIndex:i})]})),questions:[question('Logical Reasoning',2),question('Quantitative Aptitude',3)]};
const mini={...validateCsatMiniSet(miniValid),sources};
assert.equal(mini.questions.length,4);assert.deepEqual(validateCsatBankStorageContract(mini,'mini'),{valid:true,bankMode:'mini',questionCount:4});
assert.throws(()=>validateCsatBankStorageContract(mini,'full'),/bankMode does not match/);

const validatorStart=backend.indexOf('function geminiCsatNormalizeStem_('),validatorEnd=backend.indexOf('\nfunction getGeminiCsatRetryState_',validatorStart);
assert.ok(validatorStart>=0&&validatorEnd>validatorStart);
const validatorFns=backend.slice(validatorStart,validatorEnd);
const appsScriptFns=new Function('geminiCsatWordCount_',`${validatorFns}; return {valid:geminiCsatChallengeIsValid_,split:geminiCsatStudentSet_};`)(v=>(String(v||'').match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g)||[]).length);
assert.equal(appsScriptFns.valid(normalized,false),true,'Apps Script must accept the full 40-question bank.');
assert.equal(appsScriptFns.valid(mini,true),true,'Apps Script must preserve the 4-question mini bank.');
assert.equal(appsScriptFns.valid(normalized,true),false);assert.equal(appsScriptFns.valid(mini,false),false);
for(let set=0;set<4;set++){
  const delivered=appsScriptFns.split(normalized,set);
  assert.equal(delivered.questions.length,10);assert.equal(delivered.passages.length,2);
  assert.equal(delivered.questions.filter(q=>q.section==='Passage Comprehension').length,4);
  for(const section of ['Logical Reasoning','Quantitative Aptitude','Decision Making'])assert.equal(delivered.questions.filter(q=>q.section===section).length,2);
}

// A quota response must stop model hopping and hand control to the scheduled backoff.
// Stub the SDK boundary: once the SDK is installed, it does not use the test's global fetch mock.
let sdkCalls=0;
class QuotaSdk {
  constructor() { this.models={ generateContent: async()=>{ sdkCalls++; throw Object.assign(new Error('Quota exceeded'),{status:429}); } }; }
}
setGeminiSdkForTests(QuotaSdk);
try {
  await assert.rejects(
    ()=>generateDailyCsatSet('test-key','gemini-primary',{date:'2026-12-24',subject:'CSAT MCQ Concept',focus:'Current affairs'}),
    e=>e.code==='GEMINI_RATE_LIMITED'&&e.retryAfterMs===120000
  );
  assert.equal(sdkCalls,1,'HTTP 429 must stop model hopping after the first SDK request.');
} finally { setGeminiSdkForTests(undefined); }

const groundedSource=sources[0],groundedText={conceptTitle:'Evidence and public policy',currentAffairsConcept:'A grounded current affairs concept note about public administration, accountability, institutional design, evidence and policy implementation.',passages:[{text:'A grounded passage describing public policy evidence and institutional accountability.'},{text:'A second grounded passage describing programme implementation and public finance.'}],sources:[groundedSource]};
const groundedOutput=JSON.stringify(groundedText),encoded=JSON.stringify(groundedText.currentAffairsConcept),pos=groundedOutput.indexOf(encoded);
assert.equal(validateCsatPibGrounding(groundedOutput,groundedText,{groundingChunks:[{web:{uri:groundedSource.url,title:groundedSource.title}}],groundingSupports:[{segment:{startIndex:pos,endIndex:pos+encoded.length},groundingChunkIndices:[0]}]}),true);
console.log('CSAT single-request 40-question generation, four balanced 10-question student sets, historical uniqueness guard, mini-bank preservation, Apps Script validation and quota backoff tests passed.');
