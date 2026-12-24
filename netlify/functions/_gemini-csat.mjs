const DEFAULT_MODEL = "gemini-3.8-flash";
const FALLBACK_MODELS = ["gemini-3.6-flash", "gemini-3.5-flash", "gemini-3.5-flash-lite"];
const QUESTION = { type:"OBJECT", properties:{ section:{type:"STRING",enum:["Passage Comprehension","Logical Reasoning","Quantitative Aptitude"]}, passageIndex:{type:"INTEGER"}, stem:{type:"STRING"}, options:{type:"ARRAY",items:{type:"STRING"}}, correctIndex:{type:"INTEGER"}, explanation:{type:"STRING"} }, required:["section","stem","options","correctIndex","explanation"] };
const SCHEMA = { type:"OBJECT", properties:{ conceptTitle:{type:"STRING"}, currentAffairsConcept:{type:"STRING"}, passages:{type:"ARRAY",items:{type:"OBJECT",properties:{text:{type:"STRING"},question:QUESTION},required:["text","question"]}}, questions:{type:"ARRAY",items:QUESTION} }, required:["conceptTitle","currentAffairsConcept","passages","questions"] };
function cleanQuestion(q, i, section, passageIndex) {
  const stem=String(q?.stem||'').trim(), options=Array.isArray(q?.options)?q.options.map(x=>String(x||'').trim()):[], correctIndex=Number(q?.correctIndex), explanation=String(q?.explanation||'').trim();
  if(!stem||options.length!==4||options.some(x=>!x)||new Set(options).size!==4||!Number.isInteger(correctIndex)||correctIndex<0||correctIndex>3||!explanation) throw new Error(`CSAT question ${i+1} failed validation.`);
  return {id:`csat-${i+1}`,section, ...(passageIndex===undefined?{}:{passageIndex}), stem, options, correctIndex, explanation};
}
export function validateCsatSet(value) {
  if(!value||!Array.isArray(value.passages)||value.passages.length!==2||!Array.isArray(value.questions)||value.questions.length!==8) throw new Error('Gemini returned an incomplete 10-question CSAT practice set.');
  const conceptTitle=String(value.conceptTitle||'').trim(), currentAffairsConcept=String(value.currentAffairsConcept||'').trim();
  if(!conceptTitle||currentAffairsConcept.length<180) throw new Error('The current-affairs concept is missing or too short.');
  const passages=value.passages.map((p,i)=>{const text=String(p?.text||'').trim();if(text.length<180)throw new Error(`Reading passage ${i+1} is too short.`);return {text,question:cleanQuestion(p.question,i,'Passage Comprehension',i)};});
  const questions=value.questions.map((q,i)=>cleanQuestion(q,i+3,q.section));
  const count=s=>questions.filter(q=>q.section===s).length;
  if(count('Logical Reasoning')!==5||count('Quantitative Aptitude')!==3||questions.some(q=>!['Logical Reasoning','Quantitative Aptitude'].includes(q.section))) throw new Error('CSAT mix must contain 2 passage questions, 5 logical reasoning questions and 3 quantitative aptitude questions.');
  return {conceptTitle,currentAffairsConcept,passages,questions:[...passages.map(p=>p.question),...questions]};
}
export async function generateDailyCsatSet(apiKey, model = DEFAULT_MODEL, context = {}) {
  if(!String(apiKey||'').trim()) throw new Error('Gemini is not configured. Add GEMINI_API_KEY to Netlify environment variables.');
  const date=String(context.date||new Date().toISOString().slice(0,10));
  const planFocus=String(context.focus||'').slice(0,1200), planSubject=String(context.subject||'').slice(0,500);
  const models=[...new Set([model,...FALLBACK_MODELS].map(x=>String(x||'').trim()).filter(x=>/^[A-Za-z0-9._-]{3,80}$/.test(x)))].slice(0,3);
  const prompt=`Create a 30-minute daily UPSC Civil Services CSAT practice and learning concept for ${date}. Daily planner subject: ${planSubject||'CSAT MCQ Concept'}. Planner focus: ${planFocus||'Current affairs relevant to UPSC Prelims and CSAT'}. First write a concise, accurate current-affairs-linked concept note (at least 180 words) explaining one relevant current-affairs issue and its UPSC relevance, including the underlying data/reasoning literacy, governance/economy/environment/public policy context, and a short CSAT skill connection. Do not invent dates, statistics, reports, schemes or events. If a recent detail cannot be stated confidently, explain the durable issue without fabricated specifics. Then return exactly TWO distinct reading-comprehension passages, each 180-260 words, each followed by ONE four-option comprehension question. The two passages should be based on the current-affairs concept and test inference, assumptions, argument, evidence or implications. Then return exactly EIGHT additional questions: 5 Logical Reasoning and 3 Quantitative Aptitude/basic numeracy. Total is exactly 10 questions: 2 passage-linked + 5 logical + 3 quantitative. Model the language and difficulty on actual UPSC CSAT PYQ patterns without copying or claiming verbatim PYQs. Every question has exactly four distinct plausible options, one correct answer and a clear explanation. Quant questions must be solvable without a calculator and include all needed data. Logical questions must have unambiguous answers. Return JSON only matching the schema.`;
  const failures=[];
  for(const candidate of models){try{
    const response=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${candidate}:generateContent`,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':String(apiKey).trim()},body:JSON.stringify({contents:[{role:'user',parts:[{text:prompt}]}],generationConfig:{temperature:0.35,responseMimeType:'application/json',responseSchema:SCHEMA,maxOutputTokens:10000}}),signal:AbortSignal.timeout(9000)});
    const payload=await response.json().catch(()=>({}));if(!response.ok){failures.push(`${candidate}: HTTP ${response.status}`);if([400,403,404,429,500,502,503,504].includes(response.status))continue;throw new Error(payload?.error?.message||`Gemini HTTP ${response.status}`);}
    const output=payload?.candidates?.[0]?.content?.parts?.map(p=>p.text||'').join('').trim();if(!output)throw new Error('Gemini returned an empty CSAT set.');let parsed;try{parsed=JSON.parse(output);}catch{throw new Error('Gemini returned invalid CSAT JSON.');}
    return {...validateCsatSet(parsed),model:candidate};
  }catch(error){failures.push(`${candidate}: ${String(error?.message||'generation failed').slice(0,180)}`);if(error?.name==='TimeoutError'||error?.name==='AbortError'||error?.status)continue;}}
  throw new Error(`Could not generate a validated CSAT set. ${failures.slice(-4).join(' | ')}`);
}
