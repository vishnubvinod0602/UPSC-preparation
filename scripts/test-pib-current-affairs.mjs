import assert from 'node:assert/strict';
import { fetchPibCurrentAffairs, safePibUrl, quarterWindows } from '../netlify/functions/_pib-current-affairs.mjs';

const windows = quarterWindows('2026-01-01','2026-12-25');
assert.deepEqual(windows.map(x=>x.key),['2026-Q1','2026-Q2','2026-Q3','2026-Q4']);
assert.equal(windows[0].start,'2026-01-01');
assert.equal(windows[3].end,'2026-12-25');
const dateByQuarter = {
  '2026-Q1':['2026-01-15','2026-03-15'],
  '2026-Q2':['2026-04-15','2026-06-15'],
  '2026-Q3':['2026-07-15','2026-09-15'],
  '2026-Q4':['2026-10-15','2026-12-15']
};
let calls=[];
const sources = await fetchPibCurrentAffairs({
  startDate:'2026-01-01',endDate:'2026-12-25',apiKey:'test-key',model:'gemini-test',timeoutMs:1000,
  fetchImpl:async(url,options)=>{
    const body=JSON.parse(options.body),prompt=body.contents[0].parts[0].text;
    const window=windows.find(w=>prompt.includes(`Exact publication date window: ${w.start} through ${w.end}`));
    assert.ok(window,'Each Gemini request must be scoped to one exact quarter window.');
    calls.push({url:String(url),prompt,window});
    const releases=dateByQuarter[window.key].map((date,i)=>({date,url:`https://www.pib.gov.in/PressReleasePage.aspx?PRID=${window.key.replace(/\D/g,'')}${i}`,summary:`This official release describes a government programme, its institutional framework, implementation arrangements, intended beneficiaries and relevant policy objectives for examination of the underlying General Studies concept ${window.key} release ${i+1}.`}));
    const payload={candidates:[{content:{parts:[{text:JSON.stringify({releases})}]},groundingMetadata:{groundingChunks:releases.map((r,i)=>({web:{uri:r.url,title:`${window.key} official PIB release ${i+1}`} }))}}]};
    return {ok:true,status:200,json:async()=>payload};
  }
});
assert.equal(calls.length,4,'Gemini must perform one independent search per active quarter.');
assert.equal(sources.length,8);
assert.equal(new Set(sources.map(x=>x.url)).size,8);
assert.ok(sources.every(x=>x.url.startsWith('https://www.pib.gov.in/PressReleasePage.aspx?') && x.date>='2026-01-01' && x.date<='2026-12-25'));
assert.deepEqual([...new Set(sources.map(x=>x.quarter))].sort(),['2026-Q1','2026-Q2','2026-Q3','2026-Q4']);
assert.ok(calls.every(x=>x.prompt.includes('Search ONLY pib.gov.in')));
assert.equal(calls[0].url,'https://generativelanguage.googleapis.com/v1beta/models/gemini-test:generateContent');
assert.equal(safePibUrl('https://example.com/PressReleasePage.aspx?PRID=1'),'');
assert.equal(safePibUrl('https://pib.gov.in/PressReleasePage.aspx?PRID=1')!=='',true);
assert.equal(safePibUrl('http://www.pib.gov.in/PressReleasePage.aspx?PRID=1'),'');

await assert.rejects(()=>fetchPibCurrentAffairs({startDate:'2026-01-01',endDate:'2026-12-25',apiKey:'test-key',model:'gemini-test',timeoutMs:1000,fetchImpl:async(_url,options)=>{
  const prompt=JSON.parse(options.body).contents[0].parts[0].text;
  const window=windows.find(w=>prompt.includes(`Exact publication date window: ${w.start} through ${w.end}`));
  const releases=(window.key==='2026-Q2'?[]:dateByQuarter[window.key]).map((date,i)=>({date,url:`https://www.pib.gov.in/PressReleasePage.aspx?PRID=bad${window.key}${i}`,summary:'A sufficiently detailed official release summary that describes policy, institutional implementation, government objectives and relevant factual content for examination preparation.'}));
  return {ok:true,status:200,json:async()=>({candidates:[{content:{parts:[{text:JSON.stringify({releases})}]},groundingMetadata:{groundingChunks:releases.map(r=>({web:{uri:r.url,title:'PIB release'}}))}}]})};
}}),/2026-Q2: only 0\/2/);
await assert.rejects(()=>fetchPibCurrentAffairs({startDate:'2026-01-01',endDate:'2026-12-25',apiKey:'test-key',model:'gemini-test',timeoutMs:1000,fetchImpl:async()=>({ok:false,status:429,json:async()=>({error:{message:'Quota exceeded'}})})}),/Quota exceeded/);
console.log('Quarter-specific Gemini Search, exact window filtering, PIB host grounding, distinct release and fail-closed tests passed.');
