import { CSE_PRELIMS_2027_CONTENT_POLICY, classifyCsePrelimsGsArea, validateCsePrelimsGsQuestionScope } from "./_cse-prelims-2027.mjs";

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
          syllabusArea: { type: "STRING", enum: ["History and Indian National Movement", "Indian and World Geography", "Indian Polity and Governance", "Economic and Social Development", "Environment, Ecology, Biodiversity and Climate Change", "General Science and Science & Technology", "Current events of national and international importance"] },
          difficulty: { type: "STRING", enum: ["Hard", "Easy", "UPSC-level"] },
          upscCategory: { type: "STRING", enum: ["UPSC PYQ HARD", "UPSC PYQ EASY", "UPSC 2027 EXPECTED LEVEL", "Not applicable"] },
          explanation: { type: "STRING" },
          distractorMisconceptions: { type: "ARRAY", items: { type: "STRING" } },
          sourceTitle: { type: "STRING" },
          sourceDate: { type: "STRING" },
          sourceUrl: { type: "STRING" }
        },
        required: ["stem", "options", "correctIndex", "concept", "conceptTag", "syllabusArea", "difficulty", "upscCategory", "explanation", "distractorMisconceptions"]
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
  if (!Number.isInteger(day) || day < 0 || day > 108) throw new Error("Select a valid day (0 for the daily Current Affairs fallback, 1–108 for the planner).");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`)) || new Date(`${date}T00:00:00Z`).toISOString().slice(0,10) !== date) throw new Error("A valid plan date is required.");
  if (!subject || subject.length > 120 || !focus || focus.length > 1000 || phase.length > 100) throw new Error("The selected plan day is missing a valid subject or focus.");
  classifyCsePrelimsGsArea(subject, focus);
  if (count !== 40) throw new Error("The shared daily question bank must be generated as one complete 40-question request.");
  return { day, date, subject, focus, phase, count, syllabusAreas: classifyCsePrelimsGsArea(subject, focus) };
}

function cleanQuestion(q, index) {
  if (!q || typeof q !== "object") throw new Error(`Gemini returned an invalid question (${index + 1}).`);
  const stem = String(q.stem || "").trim();
  const options = Array.isArray(q.options) ? q.options.map(x => String(x || "").trim()) : [];
  const correctIndex = q.correctIndex;
  const concept = String(q.concept || "").trim();
  const conceptTag = String(q.conceptTag || "").trim();
  const syllabusArea = String(q.syllabusArea || "").trim();
  const difficulty = String(q.difficulty || "").trim();
  const upscCategory = String(q.upscCategory || "Not applicable").trim();
  const explanation = String(q.explanation || "").trim();
  const distractorMisconceptions = Array.isArray(q.distractorMisconceptions) ? q.distractorMisconceptions.map(x => String(x || "").trim()) : [];
  const sourceTitle = String(q.sourceTitle || "").trim();
  const sourceDate = String(q.sourceDate || "").trim();
  const sourceUrl = String(q.sourceUrl || "").trim();
  if (stem.length < 25 || stem.length > 1800 || options.length !== 4 || options.some(x => !x || x.length > 500) || new Set(options.map(x => x.toLowerCase())).size !== 4 || typeof correctIndex !== "number" || !Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex > 3 || !concept || concept.length > 240 || !conceptTag || conceptTag.length > 100 || !["History and Indian National Movement", "Indian and World Geography", "Indian Polity and Governance", "Economic and Social Development", "Environment, Ecology, Biodiversity and Climate Change", "General Science and Science & Technology", "Current events of national and international importance"].includes(syllabusArea) || !["Hard", "Easy", "UPSC-level"].includes(difficulty) || !explanation || explanation.length > 1600 || distractorMisconceptions.length !== 4) {
    throw new Error(`Gemini returned an incomplete or malformed question (${index + 1}). Please generate again.`);
  }
  return { stem, options, correctIndex, concept, conceptTag, syllabusArea, difficulty, upscCategory, explanation, distractorMisconceptions, ...(sourceTitle?{sourceTitle}:{}), ...(sourceDate?{sourceDate}:{}), ...(sourceUrl?{sourceUrl}:{}) };
}


function questionObjectRanges(output) {
  const key = /"questions"\s*:\s*\[/g;
  const match = key.exec(output);
  if (!match) return [];
  const arrayStart = output.indexOf("[", match.index);
  const ranges = [];
  let square = 1, curly = 0, inString = false, escaped = false, itemStart = -1;
  for (let i = arrayStart + 1; i < output.length; i++) {
    const ch = output[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') { inString = true; continue; }
    if (ch === "{") {
      if (square === 1 && curly === 0) itemStart = i;
      curly++;
    } else if (ch === "}") {
      curly--;
      if (curly === 0 && itemStart >= 0) { ranges.push({ start: itemStart, end: i + 1 }); itemStart = -1; }
    } else if (ch === "[") square++;
    else if (ch === "]") { square--; if (square === 0) break; }
  }
  return ranges;
}

export function validatePibQuestionGrounding(output, questions, groundingMetadata) {
  const chunks = groundingMetadata?.groundingChunks || [];
  const supports = groundingMetadata?.groundingSupports || [];
  const ranges = questionObjectRanges(String(output || ""));
  if (ranges.length !== questions.length) throw new Error("PIB grounding could not map every generated question to its evidence segment.");
  const pibChunkIndexes = new Map();
  chunks.forEach((chunk, index) => {
    const uri = String(chunk?.web?.uri || "");
    if (/^https:\/\/(?:www\.)?pib\.gov\.in\//i.test(uri)) pibChunkIndexes.set(uri, index);
  });
  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    const chunkIndex = pibChunkIndexes.get(String(q.sourceUrl || ""));
    if (chunkIndex === undefined) throw new Error(`Question ${i + 1} does not cite a PIB source present in Gemini grounding metadata.`);
    const range = ranges[i];
    const supported = supports.some((support) => {
      const segment = support?.segment || {};
      const start = Number(segment.startIndex), end = Number(segment.endIndex);
      if (!Number.isFinite(start) || !Number.isFinite(end) || end <= range.start || start >= range.end) return false;
      const indexes = Array.isArray(support.groundingChunkIndices) ? support.groundingChunkIndices : [];
      return indexes.includes(chunkIndex);
    });
    if (!supported) throw new Error(`Question ${i + 1} has no Gemini grounding support tied to its cited PIB release.`);
  }
  return true;
}

export function validateGeneratedQuestions(data, expectedCount, expectedDifficultyCounts = null) {
  const questions = data?.questions;
  if (!Array.isArray(questions) || questions.length !== expectedCount) throw new Error("Gemini did not return the requested number of questions.");
  const cleaned = questions.map(cleanQuestion);
  const stemFingerprints = new Set();
  for (const [index, question] of cleaned.entries()) {
    const fingerprint = String(question.stem || "").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim().replace(/\s+/g, " ");
    if (!fingerprint) throw new Error(`Question ${index + 1} has an empty stem.`);
    if (stemFingerprints.has(fingerprint)) throw new Error(`Duplicate question stem detected within the generated batch at question ${index + 1}.`);
    stemFingerprints.add(fingerprint);
  }
  if (expectedDifficultyCounts) {
    const actual = cleaned.reduce((counts, q) => { counts[q.difficulty] = (counts[q.difficulty] || 0) + 1; return counts; }, { Hard: 0, Easy: 0, "UPSC-level": 0 });
    for (const key of ["Hard", "Easy", "UPSC-level"]) if (actual[key] !== Number(expectedDifficultyCounts[key] || 0)) throw new Error(`Gemini difficulty distribution mismatch for ${key}: expected ${Number(expectedDifficultyCounts[key] || 0)}, received ${actual[key]}.`);
    const required = ["UPSC PYQ EASY", "UPSC PYQ HARD", "UPSC 2027 EXPECTED LEVEL"];
    const categoryCounts = Object.fromEntries(required.map(label => [label, cleaned.filter(q => q.difficulty === "UPSC-level" && q.upscCategory === label).length]));
    for (const label of required) if (categoryCounts[label] !== 8) throw new Error(`UPSC subtype distribution mismatch for ${label}: expected 8, received ${categoryCounts[label]}.`);
    if (cleaned.some(q => q.difficulty !== "UPSC-level" && q.upscCategory !== "Not applicable")) throw new Error("Generic Easy/Hard questions must use upscCategory Not applicable.");
  }
  if (Array.isArray(expectedDifficultyCounts?.pibSources) && expectedDifficultyCounts.pibSources.length) {
    const allowed = new Map(expectedDifficultyCounts.pibSources.map(x => [String(x.url), x]));
    for (const [i, q] of cleaned.entries()) {
      const source = allowed.get(q.sourceUrl);
      if (!source || !/^https:\/\/(?:www\.)?pib\.gov\.in\//i.test(q.sourceUrl) || q.sourceDate !== String(source.date) || q.sourceTitle !== String(source.title)) {
        throw new Error(`Question ${i + 1} is missing an exact, approved PIB source reference.`);
      }
      if (q.sourceDate < "2026-01-01" || q.sourceDate > String(expectedDifficultyCounts.currentDate || "")) throw new Error(`Question ${i + 1} uses a PIB source outside the required current-affairs date range.`);
    }
  }
  return cleaned;
}

export function getGeminiBankBatchDifficultyCounts(existingCount = 0) {
  const count = Number(existingCount);
  if (!Number.isInteger(count) || count < 0 || count > 40) throw new Error("Invalid existing daily question-bank count.");
  return { Hard: 8, Easy: 8, "UPSC-level": 24 };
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
const GENERATION_BUDGET_MS = 60000;
const MODEL_ATTEMPTS = 1;
const REQUEST_TIMEOUT_MS = 58000;
async function requestModel(plan,apiKey,model,deadline){
  const prompt = `${CSE_PRELIMS_2027_CONTENT_POLICY}

You are an expert UPSC Civil Services Prelims 2027 question setter and concept-diagnosis tutor.
Create exactly ${plan.count} high-quality four-option MCQs in ONE complete generation response for the following scheduled study-plan entry. Do not split this task into batches or return a partial set.
Plan day: ${plan.day}/108
Date: ${plan.date}
Phase: ${plan.phase}
Subject: ${plan.subject}
Today's focus: ${plan.focus}
Allowed syllabusArea values for this planner entry: ${JSON.stringify(plan.syllabusAreas)}.
Every question MUST include exactly one syllabusArea field selected from those allowed values. The tag must describe the tested concept, not merely repeat a keyword. The syllabusArea must be substantively demonstrated by the stem, concept, and explanation; do not tag a question by superficial keyword overlap. Cover the actual syllabus subtopics implied by the selected planner subject/focus, not unrelated areas.

DIFFICULTY DISTRIBUTION REQUIRED FOR THE COMPLETE 40-QUESTION DAILY BANK (exact counts):
- Easy: exactly 8
- Hard: exactly 8
- UPSC-level: exactly 24 (8 UPSC PYQ EASY, 8 UPSC PYQ HARD, 8 UPSC 2027 EXPECTED LEVEL)
Every question must include its difficulty field using exactly one of: Hard, Easy, UPSC-level. Do not substitute one category for another. Keep explanations and misconception notes focused and concise so all 40 complete questions fit in one response.
For the exactly 24 questions whose difficulty is UPSC-level, assign upscCategory with exactly EIGHT each of these labels. These are newly authored PYQ-STYLE practice questions, NOT actual UPSC previous-year questions. Never claim a generated question is an official PYQ or attach a fabricated PYQ year. Labels: "UPSC PYQ EASY", "UPSC PYQ HARD", and "UPSC 2027 EXPECTED LEVEL". Do not use any other category labels. For generic Hard and Easy questions, set upscCategory to "Not applicable".

UPSC CSE PRELIMS 2026 PAPER-STYLE FORMAT (MANDATORY):
- Model the assessment construction and presentation used in the UPSC Civil Services Preliminary Examination 2026: concise, precise stems; four options labelled A–D by the interface; exactly one best answer; close but fair distractors; no coaching-style hints, gimmicks, “all of the above”, or “none of the above” unless a genuine UPSC-style combination code is required.
- Across the 40-question GS bank, use a balanced natural variety of UPSC formats where the syllabus permits: (1) two/three/four-statement evaluation with options such as “1 and 2 only”; (2) correct pair/matching sets; (3) assertion/reason or cause-and-effect only when both propositions are independently meaningful; (4) chronological/order or sequence questions; (5) direct conceptual/factual questions; and (6) applied questions testing constitutional, economic, ecological, scientific or geographical implications.
- For statement questions, make each statement independently assessable and avoid ambiguous qualifiers. Combination options must be logically exhaustive and exactly one combination must be correct. For matching questions, ensure the mapping is unambiguous. Do not force every question into a multi-statement format.
- Keep the cognitive demand and wording close to the 2026 UPSC paper: test precise distinctions, institutional roles, consequences, principles and application; avoid unnecessarily long stems, obscure trivia, fabricated data, coaching jargon and predictable answer-position patterns. Do not reproduce or claim to reproduce any copyrighted or actual 2026 question.
- These are original practice questions modelled on the examination style, not official UPSC questions. Never label Gemini-generated questions as PYQs.

ASSESSMENT PURPOSE:
- Questions must diagnose conceptual understanding and distinguish closely related concepts, not reward keyword memorisation or trivial fact recall.
- Difficulty definitions are strict: Easy tests an essential foundational concept without obscure traps; Hard tests layered reasoning, close distinctions, multiple statements or non-obvious application; UPSC-level matches the established UPSC CSE Prelims question style and is calibrated for the 2027 examination (including statement evaluation, pairs/matching, conceptual elimination and applied understanding), without copying its questions.
- Build each question around a clear concept, relationship, mechanism, constitutional distinction, cause/effect, application, or common UPSC misconception that follows from today's focus.
- When the planner subject/focus includes Current Affairs, explicitly connect every question to a verifiable current-affairs development and its relevant GS paper (I, II, III or IV); test the underlying static concept and implications, not a news headline alone. Identify the GS paper connection in the concept/explanation. Do not invent current facts or citations; use supplied grounded source context only.
- PIB-ONLY MODE: ${Array.isArray(plan.pibSources) && plan.pibSources.length ? `This is a CSAT-planner day GS Current Affairs bank, NOT a CSAT aptitude bank. Build questions from GS Paper I syllabus areas illuminated by the PIB releases (Polity/Governance, Economy, Environment, Science & Technology, Geography, History/Culture and International Relations as relevant). Use ONLY the following official PIB press releases dated 1 January 2026 through ${plan.currentDate}. Every question MUST include sourceTitle, sourceDate and sourceUrl copied exactly from one supplied PIB source. Use Google Search grounding while drafting; every question's factual assertion must be directly supported by grounding metadata that cites that exact PIB release. Never cite or rely on non-PIB sources, even if returned by Search. Do not use any other website, publication, source, or unsupported fact. Approved PIB source material: ${JSON.stringify(plan.pibSources).slice(0,18000)}` : "This is not a PIB Current Affairs bank; follow the selected GS planner subject and focus."}
- Use varied formats: statement-based, application/scenario, pair/matching logic, cause-effect, and conceptual distinction where suitable.
- All four options must be plausible and mutually exclusive; exactly one must be defensibly correct.
- Each distractorMisconceptions entry must correspond to the option at the same index. For the correct option, write "Correct concept." For each incorrect option, explain the specific misconception or conceptual confusion that option diagnoses.
- Explanation must teach the governing concept and why the correct option is right; do not merely repeat the answer.
- Use established, stable UPSC-level knowledge. Where current-affairs linkage is required, anchor it in verified source context and explain the stable GS concept. Avoid unsupported volatile claims. Do not invent facts, constitutional articles, committees, dates, quotations, or source references. If the focus is too broad, narrow the question to a well-established core concept and make the current-affairs linkage explicit only when supported.
- Do not reveal the correct answer in the stem or options.
- No duplicate concepts or near-duplicate questions in this set.
- SYLLABUS COMPLETENESS: Treat the selected planner subject and focus as the controlling syllabus scope. Identify its major examinable subtopics internally, then distribute the 40 questions across those subtopics rather than repeating one narrow concept. For a broad planner focus, cover foundational definitions, constitutional/institutional or scientific mechanisms, processes, implications, exceptions and applied use-cases as relevant. For a narrow focus, remain focused but test its important dimensions comprehensively.
- Each question must be answerable from the information in the stem plus standard UPSC CSE syllabus knowledge; do not rely on unstated assumptions or obscure facts.
- Every question explanation must be instructional: explain the governing principle, why the selected answer is correct, and the key reason the distractors are incorrect or misleading. Explain each option's misconception in distractorMisconceptions at the matching option index.
- Avoid incomplete stems such as “Consider the following” without statements, missing data/units, missing passage/table references, undefined abbreviations, or options that do not answer the question asked.
- Use India-specific constitutional, economic, geographic and institutional context where the syllabus requires it; distinguish Union/State/local powers and similarly named institutions accurately.
- Do not invent a claim of full syllabus coverage from a single daily bank. This bank covers the selected day's subject/focus; full-syllabus coverage is achieved across the complete planner and separate revision/mock activities.
Return JSON matching the supplied schema only.`;
  let response,payload,message='';
  for(let attempt=0;attempt<MODEL_ATTEMPTS;attempt++){
    const remaining=deadline-Date.now();
    if(remaining<=250)throw Object.assign(new Error('The Gemini generation time budget was reached.'),{status:503,model});
    try{
      response=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,{
        method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':String(apiKey).trim()},
        body:JSON.stringify({contents:[{role:'user',parts:[{text:prompt}]}],...(Array.isArray(plan.pibSources)&&plan.pibSources.length?{tools:[{google_search:{}}]}:{}),generationConfig:{temperature:0.35,responseMimeType:'application/json',responseSchema:RESPONSE_SCHEMA,maxOutputTokens:16000}}),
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
  try {
    const questions=validateGeneratedQuestions(parsed,plan.count,plan.difficultyCounts);
    validateCsePrelimsGsQuestionScope(questions, plan.subject, plan.focus);
    if (Array.isArray(plan.pibSources)&&plan.pibSources.length) validatePibQuestionGrounding(output,questions,payload?.candidates?.[0]?.groundingMetadata);
    return {model,questions};
  }
  catch (error) { throw Object.assign(error instanceof Error ? error : new Error('Gemini returned malformed questions.'), {status:502,model}); }
}
export async function generateDailyConceptMcqs(context, apiKey, model = MODEL_DEFAULT, fallbackModels = DEFAULT_FALLBACK_MODELS, sharedDeadline = 0) {
  const plan=validateDailyPlanContext({...context,count:40});
  const difficultyCounts = context?.difficultyCounts;
  if (!difficultyCounts || ["Hard", "Easy", "UPSC-level"].some(k => !Number.isInteger(Number(difficultyCounts[k])) || Number(difficultyCounts[k]) < 0) || ["Hard", "Easy", "UPSC-level"].reduce((n,k)=>n+Number(difficultyCounts[k]),0)!==40) throw new Error("A valid 40-question difficulty distribution is required.");
  plan.difficultyCounts = { Hard:Number(difficultyCounts.Hard), Easy:Number(difficultyCounts.Easy), "UPSC-level":Number(difficultyCounts["UPSC-level"]) };
  if (Array.isArray(context?.pibSources) && context.pibSources.length) { plan.pibSources=context.pibSources; plan.currentDate=String(context.currentDate||""); plan.difficultyCounts.pibSources=context.pibSources; plan.difficultyCounts.currentDate=plan.currentDate; }
  if(!String(apiKey||'').trim())throw new Error('Gemini is not configured. Add GEMINI_API_KEY to Netlify environment variables.');
  const primary=String(model||MODEL_DEFAULT).trim();
  // One primary plus up to three independently configured fallbacks. Four bounded
  // attempts fit inside the single wall-clock budget; all share one quota reservation.
  const models=buildGeminiModelCandidates(primary,[...(Array.isArray(fallbackModels)?fallbackModels:[]),...DEFAULT_FALLBACK_MODELS]);
  // The scheduler supplies one deadline shared across every configured API key.
  // Direct callers retain the normal single-key 60-second budget.
  const suppliedDeadline=Number(sharedDeadline);
  const deadline=Number.isFinite(suppliedDeadline)&&suppliedDeadline>Date.now()?suppliedDeadline:Date.now()+GENERATION_BUDGET_MS;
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
