const DEFAULT_MODEL = "gemini-3.8-flash";
const FALLBACK_MODELS = ["gemini-3.6-flash", "gemini-3.5-flash", "gemini-3.5-flash-lite"];
const QUESTION = { type:"OBJECT", properties:{ section:{type:"STRING",enum:["Passage Comprehension","Logical Reasoning","Quantitative Aptitude"]}, passageIndex:{type:"INTEGER"}, stem:{type:"STRING"}, options:{type:"ARRAY",items:{type:"STRING"}}, correctIndex:{type:"INTEGER"}, explanation:{type:"STRING"} }, required:["section","stem","options","correctIndex","explanation"] };
const SCHEMA = { type:"OBJECT", properties:{ conceptTitle:{type:"STRING"}, currentAffairsConcept:{type:"STRING"}, passages:{type:"ARRAY",items:{type:"OBJECT",properties:{text:{type:"STRING"},question:QUESTION},required:["text","question"]}}, questions:{type:"ARRAY",items:QUESTION} }, required:["conceptTitle","currentAffairsConcept","passages","questions"] };
function countWords(value) { return (String(value || '').match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g) || []).length; }
function cleanQuestion(q, i, section, passageIndex) {
  const stem=String(q?.stem||'').trim(), options=Array.isArray(q?.options)?q.options.map(x=>String(x||'').trim()):[], correctIndex=Number(q?.correctIndex), explanation=String(q?.explanation||'').trim();
  if(!stem||options.length!==4||options.some(x=>!x)||new Set(options).size!==4||!Number.isInteger(correctIndex)||correctIndex<0||correctIndex>3||!explanation) throw new Error(`CSAT question ${i+1} failed validation.`);
  return {id:`csat-${i+1}`,section, ...(passageIndex===undefined?{}:{passageIndex}), stem, options, correctIndex, explanation};
}
export function validateCsatSet(value) {
  if(!value||!Array.isArray(value.passages)||value.passages.length!==2||!Array.isArray(value.questions)||value.questions.length!==8) throw new Error('Gemini returned an incomplete 10-question CSAT practice set.');
  const conceptTitle=String(value.conceptTitle||'').trim(), currentAffairsConcept=String(value.currentAffairsConcept||'').trim();
  if(!conceptTitle||countWords(currentAffairsConcept)<180) throw new Error('The current-affairs concept must contain at least 180 words.');
  const passages=value.passages.map((p,i)=>{const text=String(p?.text||'').trim();const words=countWords(text);if(words<180||words>260)throw new Error(`Reading passage ${i+1} must contain 180–260 words (received ${words}).`);return {text,question:cleanQuestion(p.question,i,'Passage Comprehension',i)};});
  const passageWords=passages.map(p=>new Set((p.text.toLowerCase().match(/[a-z0-9]{4,}/g)||[])));const overlap=passageWords[0].size&&passageWords[1].size?[...passageWords[0]].filter(w=>passageWords[1].has(w)).length/Math.min(passageWords[0].size,passageWords[1].size):1;if(overlap>0.96)throw new Error('The two reading passages are not sufficiently distinct.');
  const questions=value.questions.map((q,i)=>cleanQuestion(q,i+3,q.section));
  const stems=[...passages.map(p=>p.question.stem),...questions.map(q=>q.stem)].map(x=>x.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim());if(new Set(stems).size!==10)throw new Error('CSAT questions must have distinct question stems.');
  const count=s=>questions.filter(q=>q.section===s).length;
  if(count('Logical Reasoning')!==5||count('Quantitative Aptitude')!==3||questions.some(q=>!['Logical Reasoning','Quantitative Aptitude'].includes(q.section))) throw new Error('CSAT mix must contain 2 passage questions, 5 logical reasoning questions and 3 quantitative aptitude questions.');
  return {conceptTitle,currentAffairsConcept,passages,questions:[...passages.map(p=>p.question),...questions]};
}
export async function generateDailyCsatSet(apiKey, model = DEFAULT_MODEL, context = {}) {
  if(!String(apiKey||'').trim()) throw new Error('Gemini is not configured. Add GEMINI_API_KEY to Netlify environment variables.');
  const date=String(context.date||new Date().toISOString().slice(0,10));
  const planFocus=String(context.focus||'').slice(0,1200), planSubject=String(context.subject||'').slice(0,500);
  const models=[...new Set([model,...FALLBACK_MODELS].map(x=>String(x||'').trim()).filter(x=>/^[A-Za-z0-9._-]{3,80}$/.test(x)))];
  const sharedConcept=context.sharedConcept&&countWords(context.sharedConcept.currentAffairsConcept)>=180?context.sharedConcept:null;
  const conceptInstruction=sharedConcept?`Reuse this exact daily concept title and note without changing its factual claims: title: ${String(sharedConcept.conceptTitle||'').slice(0,220)}; note: ${String(sharedConcept.currentAffairsConcept).slice(0,5000)}. Build a fresh set of passages and questions around this same concept. Do not introduce new unsupported current-affairs facts.`:`First write a concise, accurate current-affairs-linked concept note (at least 180 words) explaining one relevant current-affairs issue and its UPSC relevance, including data/reasoning literacy, governance/economy/environment/public policy context and a short CSAT skill connection. Do not invent dates, statistics, reports, schemes or events.`;
  const prompt=`Create a daily UPSC Civil Services CSAT learning concept and set ${Number(context.batchIndex||0)+1} of four in a shared 40-question, 30-minute practice bank for ${date}. Daily planner subject: ${planSubject||'CSAT MCQ Concept'}. Planner focus: ${planFocus||'Current affairs relevant to UPSC Prelims and CSAT'}. ${conceptInstruction} Then return exactly TWO distinct reading-comprehension passages, each 180-260 words, each followed by ONE four-option question. Then return exactly FIVE Logical Reasoning and THREE Quantitative Aptitude/basic numeracy questions. Total exactly 10: 2 passage-linked + 5 logical + 3 quantitative. Model UPSC CSAT PYQ patterns without copying or claiming verbatim PYQs. Every question has four distinct plausible options, one correct answer and a clear explanation. Quant questions must be solvable without a calculator and include all needed data. Logical questions must have unambiguous answers. Return JSON only matching the schema and include a sources array.`;
  const failures=[];
  for(const candidate of models){
    let response;
    try{
      response=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${candidate}:generateContent`,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':String(apiKey).trim()},body:JSON.stringify({contents:[{role:'user',parts:[{text:prompt+' Use Google Search grounding to verify time-sensitive claims. Prefer official government, statutory-body, UN, World Bank, IMF or other primary-source pages. The JSON sources array should include source titles and URLs.'}]}],tools:[{google_search:{}}],generationConfig:{temperature:0.25,responseMimeType:'application/json',responseSchema:{...SCHEMA,properties:{...SCHEMA.properties,sources:{type:'ARRAY',items:{type:'OBJECT',properties:{title:{type:'STRING'},url:{type:'STRING'}},required:['title','url']}}},required:[...SCHEMA.required,'sources']},maxOutputTokens:10000}}),signal:AbortSignal.timeout(20000)});
    }catch(error){failures.push(`${candidate}: ${String(error?.message||'network failure').slice(0,160)}`);continue;}
    if(response.status===429){
      const header=response.headers.get('retry-after');let retryAfterMs=300000;
      if(header){const seconds=Number(header);if(Number.isFinite(seconds)&&seconds>0)retryAfterMs=Math.max(60000,seconds*1000);else{const at=Date.parse(header);if(Number.isFinite(at))retryAfterMs=Math.max(60000,at-Date.now());}}
      const payload=await response.json().catch(()=>({}));
      const error=new Error(`Gemini rate limit reached (HTTP 429). Background retry required. ${String(payload?.error?.message||'').slice(0,180)}`);
      error.code='GEMINI_RATE_LIMITED';error.retryAfterMs=Math.min(24*60*60*1000,retryAfterMs);error.model=candidate;
      throw error; // Do not hammer other models in the same quota pool.
    }
    const payload=await response.json().catch(()=>({}));
    if(!response.ok){failures.push(`${candidate}: HTTP ${response.status}`);if([400,403,404,500,502,503,504].includes(response.status))continue;throw new Error(payload?.error?.message||`Gemini HTTP ${response.status}`);}
    const output=payload?.candidates?.[0]?.content?.parts?.map(p=>p.text||'').join('').trim();if(!output){failures.push(`${candidate}: empty response`);continue;}
    let parsed;try{parsed=JSON.parse(output);}catch{failures.push(`${candidate}: invalid JSON`);continue;}
    const grounded=(payload?.candidates?.[0]?.groundingMetadata?.groundingChunks||[]).map(chunk=>chunk?.web).filter(item=>item?.uri&&item?.title).map(item=>({title:String(item.title).slice(0,180),url:String(item.uri)}));
    const sources=[...new Map(grounded.filter(x=>/^https:\/\//i.test(x.url)).map(x=>[x.url,x])).values()];
    if(!sources.length){failures.push(`${candidate}: no grounding sources`);continue;}
    return {...validateCsatSet(parsed),sources,model:candidate};
  }
  throw new Error(`Could not generate a validated CSAT set. ${failures.slice(-4).join(' | ')}`);
}
