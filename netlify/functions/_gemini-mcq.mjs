const MODEL_DEFAULT = "gemini-2.5-flash";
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
          explanation: { type: "STRING" },
          distractorMisconceptions: { type: "ARRAY", items: { type: "STRING" } }
        },
        required: ["stem", "options", "correctIndex", "concept", "conceptTag", "explanation", "distractorMisconceptions"]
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
  if (![5, 10].includes(count)) throw new Error("Choose either 5 or 10 questions.");
  return { day, date, subject, focus, phase, count };
}

function cleanQuestion(q, index) {
  if (!q || typeof q !== "object") throw new Error(`Gemini returned an invalid question (${index + 1}).`);
  const stem = String(q.stem || "").trim();
  const options = Array.isArray(q.options) ? q.options.map(x => String(x || "").trim()) : [];
  const correctIndex = q.correctIndex;
  const concept = String(q.concept || "").trim();
  const conceptTag = String(q.conceptTag || "").trim();
  const explanation = String(q.explanation || "").trim();
  const distractorMisconceptions = Array.isArray(q.distractorMisconceptions) ? q.distractorMisconceptions.map(x => String(x || "").trim()) : [];
  if (stem.length < 25 || stem.length > 1800 || options.length !== 4 || options.some(x => !x || x.length > 500) || new Set(options.map(x => x.toLowerCase())).size !== 4 || typeof correctIndex !== "number" || !Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex > 3 || !concept || concept.length > 240 || !conceptTag || conceptTag.length > 100 || !explanation || explanation.length > 1600 || distractorMisconceptions.length !== 4) {
    throw new Error(`Gemini returned an incomplete or malformed question (${index + 1}). Please generate again.`);
  }
  return { stem, options, correctIndex, concept, conceptTag, explanation, distractorMisconceptions };
}

export function validateGeneratedQuestions(data, expectedCount) {
  const questions = data?.questions;
  if (!Array.isArray(questions) || questions.length !== expectedCount) throw new Error("Gemini did not return the requested number of questions.");
  return questions.map(cleanQuestion);
}

export async function generateDailyConceptMcqs(context, apiKey, model = MODEL_DEFAULT) {
  const plan = validateDailyPlanContext(context);
  if (!String(apiKey || "").trim()) throw new Error("Gemini is not configured. Add GEMINI_API_KEY to Netlify environment variables.");
  const safeModel = /^[A-Za-z0-9._-]{3,80}$/.test(String(model || "")) ? String(model) : MODEL_DEFAULT;
  const prompt = `You are an expert UPSC Civil Services Prelims question setter and concept-diagnosis tutor.
Create exactly ${plan.count} high-quality four-option MCQs for the following scheduled study-plan entry.
Plan day: ${plan.day}/108
Date: ${plan.date}
Phase: ${plan.phase}
Subject: ${plan.subject}
Today's focus: ${plan.focus}

ASSESSMENT PURPOSE:
- Questions must diagnose conceptual understanding and distinguish closely related concepts, not reward keyword memorisation or trivial fact recall.
- Build each question around a clear concept, relationship, mechanism, constitutional distinction, cause/effect, application, or common UPSC misconception that follows from today's focus.
- Use varied formats: statement-based, application/scenario, pair/matching logic, cause-effect, and conceptual distinction where suitable.
- All four options must be plausible and mutually exclusive; exactly one must be defensibly correct.
- Each distractorMisconceptions entry must correspond to the option at the same index. For the correct option, write "Correct concept." For each incorrect option, explain the specific misconception or conceptual confusion that option diagnoses.
- Explanation must teach the governing concept and why the correct option is right; do not merely repeat the answer.
- Use established, stable UPSC-level knowledge. Avoid volatile current affairs unless the daily focus explicitly requires them. Do not invent facts, constitutional articles, committees, dates, quotations, or source references. If the focus is too broad, narrow the question to well-established core concepts within it.
- Do not reveal the correct answer in the stem or options.
- No duplicate concepts or near-duplicate questions in this set.
Return JSON matching the supplied schema only.`;

  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${safeModel}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": String(apiKey).trim() },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.35,
        responseMimeType: "application/json",
        responseSchema: RESPONSE_SCHEMA,
        maxOutputTokens: 6000
      }
    }),
    signal: AbortSignal.timeout(35000)
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = String(payload?.error?.message || `Gemini request failed (${response.status}).`).slice(0, 500);
    throw new Error(message);
  }
  const text = payload?.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("").trim();
  if (!text) throw new Error("Gemini returned an empty question set. Please try again.");
  let parsed;
  try { parsed = JSON.parse(text); } catch { throw new Error("Gemini returned invalid structured output. Please generate again."); }
  return { model: safeModel, questions: validateGeneratedQuestions(parsed, plan.count) };
}
