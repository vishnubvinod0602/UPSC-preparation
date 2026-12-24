const MODEL_DEFAULT = "gemini-3.8-flash";
export const DEFAULT_FALLBACK_MODELS = Object.freeze(["gemini-3.6-flash", "gemini-3.5-flash", "gemini-3.5-flash-lite"]);
const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    questions: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          stem: { type: "STRING" },
          options: { type: "ARRAY", items: { type: "STRING" } },
          correctIndex: { type: "INTEGER" },
          concept: { type: "STRING" },
          conceptTag: { type: "STRING" },
          difficulty: { type: "STRING", enum: ["Hard", "Easy", "UPSC-level"] },
          upscCategory: { type: "STRING", enum: ["UPSC HARD", "UPSC EASY", "UPSC PYQ HARD", "UPSC PYQ EASY", "UPSC expected level", "Not applicable"] },
          explanation: { type: "STRING" },
          distractorMisconceptions: { type: "ARRAY", items: { type: "STRING" } }
        },
        required: ["stem", "options", "correctIndex", "concept", "conceptTag", "difficulty", "upscCategory", "explanation", "distractorMisconceptions"]
      }
    }
  },
  required: ["questions"]
};

export function validateDailyPlanContext(input) {
  const day = Number(input?.day);
  const date = String(input?.date || "");
  const subject = String(input?.subject || "").trim();
  const focus = String(input?.focus || "").trim();
  const phase = String(input?.phase || "").trim();
  const count = Number(input?.count || 5);
  if (!Number.isInteger(day) || day < 1 || day > 108) throw new Error("Select a valid day from the 108-day plan.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`)) || new Date(`${date}T00:00:00Z`).toISOString().slice(0,10) !== date) throw new Error("A valid plan date is required.");
  if (!subject || subject.length > 120 || !focus || focus.length > 1000 || phase.length > 100) throw new Error("The selected plan day is missing a valid subject or focus.");
  if (count !== 10) throw new Error("The shared question bank is generated in batches of 10 questions.");
  return { day, date, subject, focus, phase, count };
}

function cleanQuestion(q, index) {
  if (!q || typeof q !== "object") throw new Error(`Gemini returned an invalid question (${index + 1}).`);
  const stem = String(q.stem || "").trim();
  const options = Array.isArray(q.options) ? q.options.map(x => String(x || "").trim()) : [];
  const correctIndex = q.correctIndex;
  const concept = String(q.concept || "").trim();
  const conceptTag = String(q.conceptTag || "").trim();
  const difficulty = String(q.difficulty || "").trim();
  const upscCategory = String(q.upscCategory || "Not applicable").trim();
  const explanation = String(q.explanation || "").trim();
  const distractorMisconceptions = Array.isArray(q.distractorMisconceptions) ? q.distractorMisconceptions.map(x => String(x || "").trim()) : [];
  if (stem.length < 25 || stem.length > 1800 || options.length !== 4 || options.some(x => !x || x.length > 500) || new Set(options.map(x => x.toLowerCase())).size !== 4 || typeof correctIndex !== "number" || !Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex > 3 || !concept || concept.length > 240 || !conceptTag || conceptTag.length > 100 || !["Hard", "Easy", "UPSC-level"].includes(difficulty) || !explanation || explanation.length > 1600 || distractorMisconceptions.length !== 4) {
    throw new Error(`Gemini returned an incomplete or malformed question (${index + 1}). Please generate again.`);
  }
  return { stem, options, correctIndex, concept, conceptTag, difficulty, upscCategory, explanation, distractorMisconceptions };
}

export function validateGeneratedQuestions(data, expectedCount, expectedDifficultyCounts = null) {
  const questions = data?.questions;
  if (!Array.isArray(questions) || questions.length !== expectedCount) throw new Error("Gemini did not return the requested number of questions.");
  const cleaned = questions.map(cleanQuestion);
  if (expectedDifficultyCounts) {
    const actual = cleaned.reduce((counts, q) => { counts[q.difficulty] = (counts[q.difficulty] || 0) + 1; return counts; }, { Hard: 0, Easy: 0, "UPSC-level": 0 });
    for (const key of ["Hard", "Easy", "UPSC-level"]) if (actual[key] !== Number(expectedDifficultyCounts[key] || 0)) throw new Error(`Gemini difficulty distribution mismatch for ${key}: expected ${Number(expectedDifficultyCounts[key] || 0)}, received ${actual[key]}.`);
    if (Number(expectedDifficultyCounts["UPSC-level"] || 0) === 5) {
      const required = ["UPSC HARD", "UPSC EASY", "UPSC PYQ HARD", "UPSC PYQ EASY", "UPSC expected level"];
      const counts = Object.fromEntries(required.map(label => [label, cleaned.filter(q => q.difficulty === "UPSC-level" && q.upscCategory === label).length]));
      for (const label of required) if (counts[label] !== 1) throw new Error(`UPSC-level subtype distribution mismatch for ${label}: expected 1, received ${counts[label]}.`);
    }
  }
  return cleaned;
}

export function getGeminiBankBatchDifficultyCounts(existingCount) {
  const count = Number(existingCount);
  if (![0, 10, 20, 30].includes(count)) throw new Error("Daily question bank must be generated in four validated batches of ten.");
  // The first three student sets each have 3 Hard, 2 Easy and 5 UPSC-level.
  // The final set uses the remaining bank balance so the 40-question bank totals
  // exactly 10 Hard, 10 Easy and 20 UPSC-level without repeating a student's questions.
  return count < 30 ? { Hard: 3, Easy: 2, "UPSC-level": 5 } : { Hard: 1, Easy: 4, "UPSC-level": 5 };
}

function isTemporaryGeminiFailure(status, message) {
  const text=String(message||'').toLowerCase();
  return [408,429,500,502,503,504].includes(Number(status)) ||
    (Number(status)===400 && /(currently experiencing high demand|temporarily overloaded|temporary overload|try again later|capacity is temporarily unavailable|quota|rate limit|model.*(not found|unavailable))/i.test(text));
}
export function isModelUnavailable(status,message){
  const text=String(message||'').toLowerCase();
  const code=Number(status);
  return [404,429,500,502,503,504].includes(code) ||
    (code===403 && /(model.*(access|permission|not authorized|unavailable)|permission.*model|not enabled|not available.*project|region.*not supported|entitlement)/i.test(text)) ||
    (code===400 && /(model.*(not found|unavailable|overload|high demand)|currently experiencing high demand|temporarily overloaded|quota|rate limit|capacity|try again later)/i.test(text));
}
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
export function buildGeminiModelCandidates(primary, fallbackModels = []) {
  return [primary, ...(Array.isArray(fallbackModels) ? fallbackModels : [])]
    .map(model => String(model || '').trim())
    .filter((model, index, all) => /^[A-Za-z0-9._-]{3,80}$/.test(model) && all.indexOf(model) === index)
    .slice(0, 4);
}

// Keep the scheduled invocation bounded while allowing a primary model and fallbacks.
// Each candidate receives the remaining shared budget, rather than a fresh full timeout.
const GENERATION_BUDGET_MS = 26000;
const MODEL_ATTEMPTS = 1;
const REQUEST_TIMEOUT_MS = 16000;
async function requestModel(plan,apiKey,model,deadline){
  const prompt = `You are an expert UPSC Civil Services Prelims question setter and concept-diagnosis tutor.
Create exactly ${plan.count} high-quality four-option MCQs for the following scheduled study-plan entry.
Plan day: ${plan.day}/108
Date: ${plan.date}
Phase: ${plan.phase}
Subject: ${plan.subject}
Today's focus: ${plan.focus}

DIFFICULTY DISTRIBUTION REQUIRED FOR THIS BATCH (exact counts):
- Hard: ${Number(plan.difficultyCounts?.Hard) || 0}
- Easy: ${Number(plan.difficultyCounts?.Easy) || 0}
- UPSC-level: ${Number(plan.difficultyCounts?.["UPSC-level"]) || 0}
Every question must include its difficulty field using exactly one of: Hard, Easy, UPSC-level. Do not substitute one category for another.
For the exactly 5 questions whose difficulty is UPSC-level, assign the field upscCategory with exactly one each of these labels: "UPSC HARD", "UPSC EASY", "UPSC PYQ HARD", "UPSC PYQ EASY", and "UPSC expected level". Each label must appear exactly once in this batch. For Hard and Easy questions, set upscCategory to "Not applicable".

ASSESSMENT PURPOSE:
- Questions must diagnose conceptual understanding and distinguish closely related concepts, not reward keyword memorisation or trivial fact recall.
- Difficulty definitions are strict: Easy tests an essential foundational concept without obscure traps; Hard tests layered reasoning, close distinctions, multiple statements or non-obvious application; UPSC-level matches the style and difficulty benchmark of the UPSC CSE Prelims 2026 paper (including statement evaluation, pairs/matching, conceptual elimination and applied understanding), without copying its questions.
- Build each question around a clear concept, relationship, mechanism, constitutional distinction, cause/effect, application, or common UPSC misconception that follows from today's focus.
- Use varied formats: statement-based, application/scenario, pair/matching logic, cause-effect, and conceptual distinction where suitable.
- All four options must be plausible and mutually exclusive; exactly one must be defensibly correct.
- Each distractorMisconceptions entry must correspond to the option at the same index. For the correct option, write "Correct concept." For each incorrect option, explain the specific misconception or conceptual confusion that option diagnoses.
- Explanation must teach the governing concept and why the correct option is right; do not merely repeat the answer.
- Use established, stable UPSC-level knowledge. Avoid volatile current affairs unless the daily focus explicitly requires them. Do not invent facts, constitutional articles, committees, dates, quotations, or source references. If the focus is too broad, narrow the question to well-established core concepts within it.
- Do not reveal the correct answer in the stem or options.
- No duplicate concepts or near-duplicate questions in this set.
Return JSON matching the supplied schema only.`;
  let response,payload,message='';
  for(let attempt=0;attempt<MODEL_ATTEMPTS;attempt++){
    const remaining=deadline-Date.now();
    if(remaining<=250)throw Object.assign(new Error('The Gemini generation time budget was reached.'),{status:503,model});
    try{
      response=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,{
        method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':String(apiKey).trim()},
        body:JSON.stringify({contents:[{role:'user',parts:[{text:prompt}]}],generationConfig:{temperature:0.35,responseMimeType:'application/json',responseSchema:RESPONSE_SCHEMA,maxOutputTokens:6000}}),
        signal:AbortSignal.timeout(Math.max(500,Math.min(REQUEST_TIMEOUT_MS,remaining-200)))
      });
      payload=await response.json().catch(()=>({}));
      if(response.ok)break;
      message=String(payload?.error?.message||`Gemini request failed (${response.status}).`).slice(0,500);
      if(!isTemporaryGeminiFailure(response.status,message)||attempt===MODEL_ATTEMPTS-1)throw Object.assign(new Error(message),{status:response.status,model});
    }catch(error){
      if(error?.name==='AbortError'||error?.name==='TimeoutError'||error?.name==='TypeError'){
        message='Temporary network or timeout failure while contacting Gemini.';
        if(attempt===MODEL_ATTEMPTS-1)throw Object.assign(new Error(message),{status:503,model});
      }else if(error?.status){throw error;}else{
        message=String(error?.message||'Temporary Gemini connection failure.');
        if(attempt===MODEL_ATTEMPTS-1)throw Object.assign(new Error(message),{status:503,model});
      }
    }
    const pause=350+Math.floor(Math.random()*250);
    if(Date.now()+pause+250<deadline)await wait(pause);
  }
  if(!response?.ok)throw Object.assign(new Error(message||'Gemini did not respond.'),{status:response?.status||503,model});
  const output=payload?.candidates?.[0]?.content?.parts?.map(p=>p.text||'').join('').trim();
  if(!output)throw Object.assign(new Error('Gemini returned an empty question set.'),{status:502,model});
  let parsed;try{parsed=JSON.parse(output);}catch{throw Object.assign(new Error('Gemini returned invalid structured output.'),{status:502,model});}
  try { return {model,questions:validateGeneratedQuestions(parsed,plan.count,plan.difficultyCounts)}; }
  catch (error) { throw Object.assign(error instanceof Error ? error : new Error('Gemini returned malformed questions.'), {status:502,model}); }
}
export async function generateDailyConceptMcqs(context, apiKey, model = MODEL_DEFAULT, fallbackModels = DEFAULT_FALLBACK_MODELS) {
  const plan=validateDailyPlanContext({...context,count:10});
  const difficultyCounts = context?.difficultyCounts;
  if (!difficultyCounts || ["Hard", "Easy", "UPSC-level"].some(k => !Number.isInteger(Number(difficultyCounts[k])) || Number(difficultyCounts[k]) < 0) || ["Hard", "Easy", "UPSC-level"].reduce((n,k)=>n+Number(difficultyCounts[k]),0)!==10) throw new Error("A valid 10-question difficulty distribution is required.");
  plan.difficultyCounts = { Hard:Number(difficultyCounts.Hard), Easy:Number(difficultyCounts.Easy), "UPSC-level":Number(difficultyCounts["UPSC-level"]) };
  if(!String(apiKey||'').trim())throw new Error('Gemini is not configured. Add GEMINI_API_KEY to Netlify environment variables.');
  const primary=String(model||MODEL_DEFAULT).trim();
  // One primary plus up to three independently configured fallbacks. Four bounded
  // attempts fit inside the single wall-clock budget; all share one quota reservation.
  const models=buildGeminiModelCandidates(primary,[...(Array.isArray(fallbackModels)?fallbackModels:[]),...DEFAULT_FALLBACK_MODELS]);
  const deadline=Date.now()+GENERATION_BUDGET_MS;
  const failures=[];
  for(let index=0;index<models.length;index++){
    const candidate=models[index];
    if(Date.now()>=deadline)break;
    try{return await requestModel(plan,apiKey,candidate,deadline);}
    catch(error){const status=Number(error?.status)||0,message=String(error?.message||'Gemini generation failed.');failures.push({model:candidate,status,message});if(!isModelUnavailable(status,message))throw error;}
  }
  const lastFailure=failures[failures.length-1];
  const detail=lastFailure?.status ? ` Last provider status: HTTP ${lastFailure.status}.` : '';
  throw Object.assign(new Error(`No configured Gemini model candidate was available within the ${Math.round(GENERATION_BUDGET_MS/1000)}-second generation window. ${failures.length} candidate(s) were attempted.${detail}`),{code:'GEMINI_MODELS_UNAVAILABLE',failures});
}
