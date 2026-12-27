import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const source=await readFile(new URL('../backend/apps-script/Google_Apps_Script_Backend.gs',import.meta.url),'utf8');
function extract(name){const start=source.indexOf(`function ${name}(`);assert.ok(start>=0,`${name} exists`);const open=source.indexOf('{',start);let depth=0,inString=null,escape=false;for(let i=open;i<source.length;i++){const c=source[i];if(inString){if(escape)escape=false;else if(c==='\\')escape=true;else if(c===inString)inString=null;continue;}if(c==='"'||c==="'"||c==='`'){inString=c;continue;}if(c==='{')depth++;if(c==='}'&&--depth===0)return source.slice(start,i+1);}throw new Error(`Unclosed function ${name}`);}
const helper=extract('geminiCsatStudentSetForCount_');
const oldHelper=extract('geminiCsatStudentSet_');
const run=new Function(`${oldHelper}\n${helper}\nreturn geminiCsatStudentSetForCount_;`)();
const passages=Array.from({length:8},(_,p)=>({id:`p${p}`,text:`Passage ${p}`,questions:[0,1].map(q=>({id:`p${p}q${q}`,section:'Passage Comprehension'}))}));
const questions=[];for(let set=0;set<4;set++)for(const section of ['Logical Reasoning','Quantitative Aptitude','Decision Making'])for(let i=0;i<2;i++)questions.push({id:`${section}-${set}-${i}`,section});
const bank={conceptTitle:'Test',currentAffairsConcept:'Test concept',passages,questions,sources:['https://example.org']};
const batches=[run(bank,0,15,15),run(bank,1,15,15),run(bank,2,10,15)];
assert.deepEqual(batches.map(x=>x.questions.length),[15,15,10]);
assert.deepEqual(batches.map(x=>x.passages.length),[3,3,2]);
for(const [i,b] of batches.entries()){
  const count=section=>b.questions.filter(q=>q.section===section).length;
  assert.equal(count('Passage Comprehension'),i===2?4:6);
  assert.equal(count('Logical Reasoning'),i===2?2:3);
  assert.equal(count('Quantitative Aptitude'),i===2?2:3);
  assert.equal(count('Decision Making'),i===2?2:3);
}
const ids=batches.flatMap(b=>b.questions.map(q=>q.id));
assert.equal(new Set(ids).size,40,'15 + 15 + 10 CSAT sets cover all 40 questions without overlap');
console.log('v279 CSAT distribution passed: balanced 15 + 15 + 10 sets cover all 40 bank questions without repeats.');
