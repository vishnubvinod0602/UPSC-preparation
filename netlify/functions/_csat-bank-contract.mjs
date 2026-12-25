/** Validate the complete CSAT bank immediately before persistence. */
export function validateCsatBankStorageContract(challenge, bankMode) {
  const mini = bankMode === "mini";
  const expectedTotal = mini ? 4 : 40;
  const expectedPassageCount = mini ? 2 : 8;
  const expectedPassageQuestions = mini ? 1 : 2;
  const expectedOther = mini ? 2 : 24;
  if (!challenge || typeof challenge !== "object" || challenge.bankMode !== bankMode) {
    throw new Error("CSAT challenge bankMode does not match the planner bank.");
  }
  if (!Array.isArray(challenge.passages) || challenge.passages.length !== expectedPassageCount ||
      !Array.isArray(challenge.questions) || challenge.questions.length !== expectedTotal) {
    throw new Error(`CSAT ${bankMode} challenge must contain exactly ${expectedTotal} normalized questions.`);
  }
  const nested = [];
  challenge.passages.forEach((passage, index) => {
    if (!passage || !Array.isArray(passage.questions) || passage.questions.length !== expectedPassageQuestions) {
      throw new Error(`CSAT passage ${index + 1} has an invalid question count.`);
    }
    passage.questions.forEach(question => nested.push(question));
  });
  const flatPassage = challenge.questions.filter(q => q?.section === "Passage Comprehension");
  const nonPassage = challenge.questions.filter(q => q?.section !== "Passage Comprehension");
  if (nested.length !== (mini ? 2 : 16) || flatPassage.length !== nested.length || nonPassage.length !== expectedOther) {
    throw new Error("CSAT normalized question list does not match its passage and non-passage sections.");
  }
  const key = q => `${String(q?.id || "")}|${String(q?.stem || "")}`;
  const nestedKeys = nested.map(key), flatKeys = flatPassage.map(key);
  if (nestedKeys.some(k => !flatKeys.includes(k)) || flatKeys.some(k => !nestedKeys.includes(k))) {
    throw new Error("CSAT nested passage questions and normalized question list do not match.");
  }
  const counts = {
    logical: nonPassage.filter(q => q.section === "Logical Reasoning").length,
    quantitative: nonPassage.filter(q => q.section === "Quantitative Aptitude").length,
    decision: nonPassage.filter(q => q.section === "Decision Making").length
  };
  const expected = mini ? { logical: 1, quantitative: 1, decision: 0 } : { logical: 8, quantitative: 8, decision: 8 };
  if (JSON.stringify(counts) !== JSON.stringify(expected)) throw new Error("CSAT normalized question distribution does not match the planner bank.");
  for (const [index, question] of challenge.questions.entries()) {
    if (!question || !String(question.stem || "").trim() || !Array.isArray(question.options) || question.options.length !== 4 ||
        new Set(question.options.map(String)).size !== 4 || !Number.isInteger(question.correctIndex) ||
        question.correctIndex < 0 || question.correctIndex > 3 || !String(question.explanation || "").trim()) {
      throw new Error(`CSAT question ${index + 1} failed the storage contract.`);
    }
  }
  const normalize = value => String(value || "").normalize("NFKC").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  if (new Set(challenge.questions.map(q => normalize(q.stem))).size !== expectedTotal) throw new Error("CSAT question stems must be unique across the complete bank.");
  if (!mini) {
    for (let set = 0; set < 4; set++) {
      const slice = challenge.passages.slice(set * 2, set * 2 + 2).flatMap(p => p.questions)
        .concat(nonPassage.slice(set * 6, set * 6 + 6));
      const sectionCount = section => slice.filter(q => q.section === section).length;
      if (slice.length !== 10 || sectionCount("Passage Comprehension") !== 4 || sectionCount("Logical Reasoning") !== 2 ||
          sectionCount("Quantitative Aptitude") !== 2 || sectionCount("Decision Making") !== 2) {
        throw new Error(`CSAT student set ${set + 1} does not preserve the required 4/2/2/2 category mix.`);
      }
    }
  }
  return { valid: true, bankMode, questionCount: expectedTotal };
}
