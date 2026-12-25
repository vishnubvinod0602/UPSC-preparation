/**
 * Shared CSAT challenge contract used immediately before persistence.
 * The Apps Script backend repeats these checks server-side.
 */
export function validateCsatBankStorageContract(challenge, bankMode) {
  const mini = bankMode === "mini";
  const expectedTotal = mini ? 4 : 10;
  const expectedPassageCount = mini ? 1 : 2;
  const expectedPassageQuestions = mini ? 1 : 2;
  const expectedOther = mini ? 2 : 6;
  if (!challenge || typeof challenge !== "object" || challenge.bankMode !== bankMode) {
    throw new Error("CSAT challenge bankMode does not match the planner bank.");
  }
  if (!Array.isArray(challenge.passages) || challenge.passages.length !== 2 ||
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
  if (nested.length !== (mini ? 2 : 4) || flatPassage.length !== nested.length || nonPassage.length !== expectedOther) {
    throw new Error("CSAT normalized question list does not match its passage and non-passage sections.");
  }
  const key = q => `${String(q?.id || "")}|${String(q?.stem || "")}`;
  const nestedKeys = nested.map(key);
  const flatKeys = flatPassage.map(key);
  if (nestedKeys.some(k => !flatKeys.includes(k)) || flatKeys.some(k => !nestedKeys.includes(k))) {
    throw new Error("CSAT nested passage questions and normalized question list do not match.");
  }
  const counts = {
    logical: nonPassage.filter(q => q.section === "Logical Reasoning").length,
    quantitative: nonPassage.filter(q => q.section === "Quantitative Aptitude").length,
    decision: nonPassage.filter(q => q.section === "Decision Making").length
  };
  const expected = mini ? { logical: 1, quantitative: 1, decision: 0 } : { logical: 2, quantitative: 2, decision: 2 };
  if (JSON.stringify(counts) !== JSON.stringify(expected)) {
    throw new Error("CSAT normalized question distribution does not match the planner bank.");
  }
  for (const [index, question] of challenge.questions.entries()) {
    if (!question || !String(question.stem || "").trim() ||
        !Array.isArray(question.options) || question.options.length !== 4 ||
        new Set(question.options.map(String)).size !== 4 ||
        !Number.isInteger(question.correctIndex) || question.correctIndex < 0 ||
        question.correctIndex > 3 || !String(question.explanation || "").trim()) {
      throw new Error(`CSAT question ${index + 1} failed the storage contract.`);
    }
  }
  if (new Set(challenge.questions.map(q => String(q.id || ""))).size !== expectedTotal) {
    throw new Error("CSAT question IDs must be unique before persistence.");
  }
  return { valid: true, bankMode, questionCount: expectedTotal };
}
