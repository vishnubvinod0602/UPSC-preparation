import { CSE_PRELIMS_2027_CONTENT_POLICY, validateCsePrelimsCsatQuestionScope } from "./_cse-prelims-2027.mjs";
import { safePibUrl } from "./_pib-current-affairs.mjs";
const DEFAULT_MODEL = "gemini-3.8-flash";
const FALLBACK_MODELS = ["gemini-3.6-flash", "gemini-3.5-flash", "gemini-3.5-flash-lite"];
const QUESTION = { type:"OBJECT", properties:{ section:{type:"STRING",enum:["Passage Comprehension","Logical Reasoning","Quantitative Aptitude","Decision Making"]}, passageIndex:{type:"INTEGER"}, stem:{type:"STRING"}, options:{type:"ARRAY",items:{type:"STRING"}}, correctIndex:{type:"INTEGER"}, explanation:{type:"STRING"} }, required:["section","stem","options","correctIndex","explanation"] };
const SCHEMA = { type:"OBJECT", properties:{ conceptTitle:{type:"STRING"}, currentAffairsConcept:{type:"STRING"}, passages:{type:"ARRAY",items:{type:"OBJECT",properties:{text:{type:"STRING"},questions:{type:"ARRAY",items:QUESTION}},required:["text","questions"]}}, questions:{type:"ARRAY",items:QUESTION} }, required:["conceptTitle","currentAffairsConcept","passages","questions"] };
function countWords(value) { return (String(value || '').match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g) || []).length; }
function cleanQuestion(q, i, section, passageIndex) {
  const stem=String(q?.stem||'').trim(), options=Array.isArray(q?.options)?q.options.map(x=>String(x||'').trim()):[], correctIndex=Number(q?.correctIndex), explanation=String(q?.explanation||'').trim();
  if(!stem||options.length!==4||options.some(x=>!x)||new Set(options).size!==4||!Number.isInteger(correctIndex)||correctIndex<0||correctIndex>3||!explanation) throw new Error(`CSAT question ${i+1} failed validation.`);
  return {id:`csat-${i+1}`,section, ...(passageIndex===undefined?{}:{passageIndex}), stem, options, correctIndex, explanation};
}
export function validateCsatSet(value) {
  if(!value||!Array.isArray(value.passages)||value.passages.length!==8||!Array.isArray(value.questions)||value.questions.length!==24) throw new Error('Gemini returned an incomplete 40-question CSAT practice bank.');
  const conceptTitle=String(value.conceptTitle||'').trim(), currentAffairsConcept=String(value.currentAffairsConcept||'').trim();
  if(!conceptTitle||countWords(currentAffairsConcept)<180) throw new Error('The current-affairs concept must contain at least 180 words.');
  const passages=value.passages.map((p,i)=>{const text=String(p?.text||'').trim();const words=countWords(text);if(words<180||words>260)throw new Error(`Reading passage ${i+1} must contain 180–260 words (received ${words}).`);if(!Array.isArray(p.questions)||p.questions.length!==2)throw new Error(`Reading passage ${i+1} must have exactly two questions.`);return {text,questions:p.questions.map((q,j)=>cleanQuestion(q,i*2+j,'Passage Comprehension',i))};});
  for(let i=0;i<passages.length;i+=2){const a=new Set((passages[i].text.toLowerCase().match(/[a-z0-9]{4,}/g)||[])),b=new Set((passages[i+1].text.toLowerCase().match(/[a-z0-9]{4,}/g)||[]));const overlap=a.size&&b.size?[...a].filter(w=>b.has(w)).length/Math.min(a.size,b.size):1;if(overlap>0.96)throw new Error(`CSAT passages ${i+1} and ${i+2} are not sufficiently distinct.`);}
  const rawQuestions=value.questions.map((q,i)=>cleanQuestion(q,i+16,q.section));
  const questions=Array.from({length:4},(_,set)=>['Logical Reasoning','Quantitative Aptitude','Decision Making'].flatMap(section=>rawQuestions.filter(q=>q.section===section).slice(set*2,set*2+2))).flat();
  const passageQuestions=passages.flatMap(p=>p.questions);
  const stems=[...passageQuestions.map(q=>q.stem),...questions.map(q=>q.stem)].map(x=>x.toLowerCase().normalize('NFKC').replace(/[^a-z0-9]+/g,' ').trim());if(new Set(stems).size!==40)throw new Error('CSAT questions must have 40 distinct question stems.');
  const count=s=>questions.filter(q=>q.section===s).length;
  if(passageQuestions.length!==16||count('Logical Reasoning')!==8||count('Quantitative Aptitude')!==8||count('Decision Making')!==8||questions.some(q=>!['Logical Reasoning','Quantitative Aptitude','Decision Making'].includes(q.section))) throw new Error('CSAT mix must contain 16 passage questions, 8 logical reasoning, 8 quantitative aptitude and 8 decision-making questions.');
  const validatedQuestions=[...passageQuestions,...questions];
  validateCsePrelimsCsatQuestionScope(validatedQuestions);
  return {conceptTitle,currentAffairsConcept,passages,questions:validatedQuestions,bankMode:"full"};
}

export function validateCsatMiniSet(value) {
  if(!value||!Array.isArray(value.passages)||value.passages.length!==2||!Array.isArray(value.questions)||value.questions.length!==2) throw new Error("Gemini returned an incomplete four-question CSAT mini set.");
  const conceptTitle=String(value.conceptTitle||"").trim(),currentAffairsConcept=String(value.currentAffairsConcept||"").trim();
  if(!conceptTitle||countWords(currentAffairsConcept)<180)throw new Error("The current-affairs concept must contain at least 180 words.");
  const passages=value.passages.map((p,i)=>{const text=String(p?.text||"").trim(),words=countWords(text);if(words<180||words>260)throw new Error(`Reading passage ${i+1} must contain 180–260 words.`);if(!Array.isArray(p.questions)||p.questions.length!==1)throw new Error(`Reading passage ${i+1} must have exactly one question in mini mode.`);return {text,questions:p.questions.map((q,j)=>cleanQuestion(q,i,"Passage Comprehension",i))};});
  const questions=value.questions.map((q,i)=>cleanQuestion(q,i+2,q.section));
  if(questions.filter(q=>q.section==="Logical Reasoning").length!==1||questions.filter(q=>q.section==="Quantitative Aptitude").length!==1||questions.some(q=>!["Logical Reasoning","Quantitative Aptitude"].includes(q.section)))throw new Error("CSAT mini set must contain exactly one logical-reasoning and one quantitative-aptitude question.");
  const all=[...passages.flatMap(p=>p.questions),...questions];
  if(new Set(all.map(q=>q.stem.toLowerCase().replace(/[^a-z0-9]+/g," ").trim())).size!==4)throw new Error("CSAT mini questions must have distinct stems.");
  const words=passages.map(p=>new Set((p.text.toLowerCase().match(/[a-z0-9]{4,}/g)||[])));const overlap=words[0].size&&words[1].size?[...words[0]].filter(w=>words[1].has(w)).length/Math.min(words[0].size,words[1].size):1;if(overlap>0.96)throw new Error("The two reading passages are not sufficiently distinct.");
  validateCsePrelimsCsatQuestionScope(all);
  return {conceptTitle,currentAffairsConcept,passages,questions:all,bankMode:"mini"};
}


function validateCsatPibGrounding(output, value, groundingMetadata) {
  const sources = Array.isArray(value?.sources) ? value.sources : [];
  const chunks = groundingMetadata?.groundingChunks || [];
  const supports = groundingMetadata?.groundingSupports || [];
  const grounded = new Map();
  chunks.forEach((chunk, index) => {
    const web = chunk?.web || {};
    const url = safePibUrl(web.uri);
    if (url) grounded.set(url, { index, title: String(web.title || '').trim() });
  });
  const approved = new Map();
  for (const source of sources) {
    const url = safePibUrl(source?.url);
    const match = url && grounded.get(url);
    if (!match || !String(source?.title || '').trim() || (match.title && String(source.title).trim() !== match.title)) {
      throw new Error('CSAT current-affairs sources must exactly match official PIB URLs and titles in Gemini grounding metadata.');
    }
    approved.set(url, match.index);
  }
  if (!approved.size) throw new Error('CSAT current-affairs content has no verified official PIB source.');
  const raw = String(output || '');
  // PIB provenance applies to the current-affairs concept note only. CSAT
  // comprehension passages are independent UPSC-level reading exercises and
  // may use general, static or analytical subject matter without PIB sourcing.
  const requiredTexts = [['concept note', value.currentAffairsConcept]];
  for (const [label, textValue] of requiredTexts) {
    const encoded = JSON.stringify(String(textValue || ''));
    const start = raw.indexOf(encoded);
    if (start < 0) throw new Error(`Could not map the CSAT ${label} to Gemini's grounded response text.`);
    const end = start + encoded.length;
    const hasPibSupport = supports.some(support => {
      const segment = support?.segment || {};
      const a = Number(segment.startIndex), b = Number(segment.endIndex);
      if (!Number.isFinite(a) || !Number.isFinite(b) || b <= start || a >= end) return false;
      return (Array.isArray(support.groundingChunkIndices) ? support.groundingChunkIndices : []).some(index => [...approved.values()].includes(index));
    });
    if (!hasPibSupport) throw new Error(`CSAT ${label} has no Gemini grounding support tied to a cited PIB release.`);
  }
  return true;
}

export async function generateDailyCsatSet(apiKey, model = DEFAULT_MODEL, context = {}) {
  if(!String(apiKey||'').trim()) throw new Error('Gemini is not configured. Add GEMINI_API_KEY to Netlify environment variables; GS and CSAT share this server-side API key.');
  const date=String(context.date||new Date().toISOString().slice(0,10));
  const planFocus=String(context.focus||'').slice(0,1200), planSubject=String(context.subject||'').slice(0,500);
  const models=[...new Set([model,...FALLBACK_MODELS].map(x=>String(x||'').trim()).filter(x=>/^[A-Za-z0-9._-]{3,80}$/.test(x)))];
  const sharedConcept=context.sharedConcept&&countWords(context.sharedConcept.currentAffairsConcept)>=180?context.sharedConcept:null;
  const conceptInstruction=sharedConcept?`Reuse this exact daily concept title and note without changing its factual claims: title: ${String(sharedConcept.conceptTitle||'').slice(0,220)}; note: ${String(sharedConcept.currentAffairsConcept).slice(0,5000)}. Build fresh, independent UPSC-level comprehension passages and questions. Passage topics may be general, analytical or static and do not require PIB sourcing. Keep any current-affairs facts in the concept note supported only by official PIB releases.`:`First write a concise, accurate current-affairs-linked concept note (at least 180 words) explaining one relevant current-affairs issue and its UPSC relevance, including data/reasoning literacy, governance/economy/environment/public policy context and a short CSAT skill connection. Any current-affairs fact in the concept note must be grounded ONLY in an official Press Information Bureau release on pib.gov.in. Do not invent dates, statistics, reports, schemes or events. The two reading-comprehension passages are independent UPSC-level exercises: they may cover general, static, conceptual, argumentative or analytical topics and do NOT need PIB sources or Google Search grounding. Do not require passage facts to appear in the PIB sources array.`;
  const miniMode=String(context.bankMode||"full")==="mini";
  const prompt=`${CSE_PRELIMS_2027_CONTENT_POLICY}\n\n`+(miniMode
    ? `Create a daily UPSC Civil Services CSE Prelims 2027 CSAT mini practice bank for ${date}. Daily planner subject: ${planSubject}. Planner focus: ${planFocus}. ${conceptInstruction} Return exactly TWO distinct reading-comprehension passages, each 180-260 words, with exactly ONE four-option question per passage. Then return exactly ONE Logical Reasoning and ONE Quantitative Aptitude/basic numeracy question. Total exactly FOUR questions: 2 passage-linked + 1 logical + 1 quantitative. Do not include decision-making questions. Use UPSC Civil Services Prelims CSAT difficulty. Every question must have four plausible options, one correct answer and a clear explanation. Quantitative question must be solvable without a calculator. Return JSON only matching the schema and include a sources array.`
    : `Create the COMPLETE daily UPSC Civil Services CSE Prelims 2027 CSAT learning concept and shared 40-question, 30-minute practice bank in ONE response for ${date}. Daily planner subject: ${planSubject||'CSAT MCQ Concept'}. Planner focus: ${planFocus||'Current affairs relevant to UPSC Prelims and CSAT'}. ${conceptInstruction} Generate exactly EIGHT distinct reading-comprehension passages, each 180-260 words, each followed by exactly TWO four-option questions (16 passage questions total). Then return exactly EIGHT Logical Reasoning, EIGHT Quantitative Aptitude/basic numeracy and EIGHT Decision Making questions. Total exactly 40: 16 passage-linked + 8 logical + 8 quantitative + 8 decision-making. Keep questions suitable for four student sets of 10: each consecutive pair of passages plus six non-passage questions must form one balanced set containing 4 passage comprehension, 2 logical reasoning, 2 quantitative aptitude and 2 decision-making questions. Do not repeat a question, scenario, numerical structure or reasoning puzzle elsewhere in this bank. Model the UPSC CSE Prelims 2026 CSAT Paper II examination style without copying or claiming verbatim PYQs. Use realistic comprehension passages that test inference, central idea, assumptions, implications and argument evaluation; logical-reasoning questions with sufficient information and one unambiguous solution; Class X-level numeracy and data interpretation with all required data; and decision-making scenarios with defensible, public-interest-oriented choices. Every question has exactly four distinct plausible options, one best answer and a clear explanation. Avoid coaching gimmicks, artificial trick wording, unsupported facts, and “all/none of the above” options. These are original practice questions, never official PYQs. Quant questions must be solvable without a calculator and include all needed data. Logical questions must have unambiguous answers. Return JSON only matching the schema and include a sources array.`);
  const failures=[];
  for(const candidate of models){
    let response;
    try{
      response=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${candidate}:generateContent`,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':String(apiKey).trim()},body:JSON.stringify({contents:[{role:'user',parts:[{text:prompt+' Use Google Search grounding for the current-affairs concept note only. Any current-affairs claims in that concept note must use ONLY official Press Information Bureau releases hosted on pib.gov.in; do not use newspapers, coaching sites, other government domains or other sources for those claims. The JSON sources array must include exact official PIB titles and URLs supporting the concept note. The two reading-comprehension passages are independent UPSC-level practice material and are exempt from PIB sourcing and grounding requirements. If no PIB-grounded source is available for the concept note, do not fabricate one.'}]}],tools:[{google_search:{}}],generationConfig:{temperature:0.25,responseMimeType:'application/json',responseSchema:{...SCHEMA,properties:{...SCHEMA.properties,sources:{type:'ARRAY',items:{type:'OBJECT',properties:{title:{type:'STRING'},url:{type:'STRING'}},required:['title','url']}}},required:[...SCHEMA.required,'sources']},maxOutputTokens:30000}}),signal:AbortSignal.timeout(45000)});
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
    const sources=[...new Map(grounded.filter(x=>safePibUrl(x.url)).map(x=>[x.url,x])).values()];
    if(!sources.length){failures.push(`${candidate}: no official PIB grounding sources for current-affairs context`);continue;}
    try {
      validateCsatPibGrounding(output, parsed, payload?.candidates?.[0]?.groundingMetadata);
    } catch (groundingError) {
      failures.push(`${candidate}: ${String(groundingError?.message || 'CSAT PIB grounding validation failed').slice(0,220)}`);
      continue;
    }
    return {...(miniMode?validateCsatMiniSet(parsed):validateCsatSet(parsed)),sources,model:candidate};
  }
  throw new Error(`Could not generate a validated CSAT set. ${failures.slice(-4).join(' | ')}`);
}

export { validateCsatPibGrounding };
