/** Website-wide academic scope contract for the UPSC Civil Services Preliminary Examination 2027. */
export const CSE_PRELIMS_2027_CONTENT_POLICY = `EXAMINATION-WIDE CONTENT STANDARD — UPSC CIVIL SERVICES PRELIMINARY EXAMINATION 2027
This platform is exclusively for UPSC CSE Prelims 2027. Do not create generic competitive-exam, SSC, banking, railway, state-PSC or trivia material.
GENERAL STUDIES PAPER I scope: current events of national and international importance; History of India and Indian National Movement; Indian and World Geography (physical, social and economic); Indian Polity and Governance (Constitution, political system, Panchayati Raj, public policy and rights issues); Economic and Social Development (sustainable development, poverty, inclusion, demographics and social-sector initiatives); Environment, Ecology, Biodiversity and Climate Change; and General Science / science and technology relevant to the syllabus.
CSAT PAPER II scope: comprehension; interpersonal and communication skills; logical reasoning and analytical ability; decision-making and problem-solving; general mental ability; basic numeracy (numbers and their relations, orders of magnitude; Class X level); and data interpretation (charts, graphs, tables, data sufficiency; Class X level). Keep CSAT reading passages independently UPSC-relevant; passages do not need PIB sourcing.
Every learning item, mock, explanation, revision activity and diagnostic must map to one or more of these Prelims syllabus areas and prepare for the 2027 examination. Prefer conceptual understanding, application, elimination, statement evaluation and plausible UPSC-style distractors over trivia.
PYQ INTEGRITY: distinguish verified, verbatim official UPSC previous-year questions from newly authored PYQ-style practice. Never label generated questions as actual PYQs, invent a PYQ year, or imply official UPSC authorship. Expected-level questions are forecasts/practice, not predictions or official questions.
CURRENT-AFFAIRS POLICY: when a planner mode specifically calls for current affairs, use only its configured official PIB-grounded source evidence. Do not introduce unsupported facts or substitute non-PIB sources. For non-current-affairs planner days, follow the selected GS syllabus subject and focus.
QUALITY CONTROL: one defensible correct answer; plausible mutually exclusive distractors; accurate explanation; no ambiguous wording, unsupported claims, irrelevant trivia, or content outside the CSE Prelims 2027 scope.`;


/** Map a planner entry to the official CSE Prelims GS-I syllabus scope. */
export function classifyCsePrelimsGsArea(subject, focus = "") {
  const text = `${String(subject || "")} ${String(focus || "")}`.toLowerCase();
  const rules = [
    ["History and Indian National Movement", /\b(history|historical|ancient|medieval|modern india|freedom struggle|national movement|art and culture|heritage)\b/],
    ["Indian and World Geography", /\b(geography|geographical|mapping|maps?|physical geography|climatology|oceanography|geomorphology|resources|industries|population geography)\b/],
    ["Indian Polity and Governance", /\b(polity|constitution|constitutional|governance|parliament|legislature|executive|judiciary|federalism|fundamental rights|panchayati raj|public policy|election|local government)\b/],
    ["Economic and Social Development", /\b(economy|economic|banking|rbi|budget|fiscal|monetary|inflation|poverty|inclusion|demograph|social development|employment|taxation|gdp|trade)\b/],
    ["Environment, Ecology, Biodiversity and Climate Change", /\b(environment|ecology|biodiversity|climate|conservation|ecosystem|wildlife|forest|pollution|wetland|species|protected area|sustainab)\b/],
    ["General Science and Science & Technology", /\b(science|technology|scientific|space|isro|biotechnology|artificial intelligence|ai\b|quantum|semiconductor|nuclear|health science|physics|chemistry|biology)\b/],
    ["Current events of national and international importance", /\b(current affairs|current events|international relations|international organisation|summit|treaty|foreign affairs|national importance)\b/],
    ["Integrated GS revision and assessment", /\b(revision|mixed gs|integrated gs|full syllabus|mock test|prelims test|cse prelims)\b/]
  ];
  const matches = rules.filter(([, pattern]) => pattern.test(text)).map(([area]) => area);
  if (matches.includes("Current events of national and international importance")) {
    for (const area of [
      "History and Indian National Movement",
      "Indian and World Geography",
      "Indian Polity and Governance",
      "Economic and Social Development",
      "Environment, Ecology, Biodiversity and Climate Change",
      "General Science and Science & Technology"
    ]) if (!matches.includes(area)) matches.push(area);
  }
  if (!matches.length) throw new Error("The planner subject/focus is not mapped to the UPSC CSE Prelims 2027 GS Paper I syllabus. Select a recognised GS syllabus area.");
  return matches;
}

const GS_AREA_EVIDENCE = {
  "History and Indian National Movement": /\b(history|historical|civilisation|dynasty|empire|movement|nationalism|freedom|reform|heritage|architecture|literature|art|culture|archaeolog)\b/i,
  "Indian and World Geography": /\b(geograph|latitude|longitude|monsoon|climate|river|mountain|plateau|ocean|soil|resource|population|migration|map|region|earthquake|volcano|erosion)\b/i,
  "Indian Polity and Governance": /\b(constitution|parliament|legislature|executive|judiciar|federal\\w*|governance|fundamental|rights|directive|amendment|election|commission|panchayat|municipal|accountability|ordinance|bill|court)\b/i,
  "Economic and Social Development": /\b(econom|bank|rbi|budget|fiscal|monetary|inflation|poverty|inclusion|demograph|employment|tax|gdp|trade|market|development|finance|investment|subsidy)\b/i,
  "Environment, Ecology, Biodiversity and Climate Change": /\b(environment|ecolog|biodivers|climate|conservation|ecosystem|wildlife|forest|pollution|wetland|species|protected|carbon|emission|habitat|sustainab)\b/i,
  "General Science and Science & Technology": /\b(science|technology|scientific|space|isro|biotech|artificial intelligence|quantum|semiconductor|nuclear|physics|chemistry|biology|genetic|satellite|energy|vaccine)\b/i,
  "Current events of national and international importance": /\b(current affair|international|summit|treaty|organisation|organization|diplomac|bilateral|multilateral|global|national|policy|scheme|report|index)\b/i,
  "Integrated GS revision and assessment": /\b(history|geograph|polity|constitution|econom|environment|ecolog|science|technology|governance|biodivers|climate|parliament|freedom|monsoon)\b/i
};

/** Reject a GS batch if a generated item cannot be tied to the selected syllabus area. */
export function validateCsePrelimsGsQuestionScope(questions, subject, focus = "") {
  if (!Array.isArray(questions) || !questions.length) throw new Error("A non-empty GS question batch is required for syllabus validation.");
  const areas = classifyCsePrelimsGsArea(subject, focus);
  for (const [index, question] of questions.entries()) {
    const declaredArea = String(question?.syllabusArea || "").trim();
    if (!declaredArea || !areas.includes(declaredArea)) {
      throw new Error(`Question ${index + 1} has no valid syllabusArea tag for the selected CSE Prelims GS syllabus (${areas.join(", ")}).`);
    }
    const evidencePattern = GS_AREA_EVIDENCE[declaredArea];
    const searchable = [question?.stem, question?.concept, question?.conceptTag, question?.explanation].join(" ");
    if (!evidencePattern || !evidencePattern.test(searchable)) {
      throw new Error(`Question ${index + 1} is tagged as ${declaredArea}, but its content does not demonstrate a clear connection to that syllabus area.`);
    }
    if (String(question?.explanation || "").trim().length < 80) {
      throw new Error(`Question ${index + 1} needs a teaching-quality explanation of at least 80 characters.`);
    }
    if (String(question?.concept || "").trim().length < 8 || String(question?.conceptTag || "").trim().length < 3) {
      throw new Error(`Question ${index + 1} is missing a meaningful concept or concept tag.`);
    }
  }
  return { areas, validatedCount: questions.length };
}

/** Validate the question section for CSAT independently of GS current-affairs sourcing. */
export function validateCsePrelimsCsatQuestionScope(questions) {
  const allowed = new Set(["Passage Comprehension", "Logical Reasoning", "Quantitative Aptitude", "Decision Making"]);
  if (!Array.isArray(questions) || !questions.length || questions.some(q => !allowed.has(String(q?.section || "")))) {
    throw new Error("CSAT content must map to UPSC CSE Prelims Paper II comprehension, reasoning, numeracy or decision-making.");
  }
  return true;
}
