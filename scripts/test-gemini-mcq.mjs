import assert from "node:assert/strict";
import { validateDailyPlanContext, validateGeneratedQuestions } from "../netlify/functions/_gemini-mcq.mjs";

const context = { day: 12, date: "2027-01-08", phase: "First coverage", subject: "Polity", focus: "Parliamentary system and executive accountability", count: 5 };
assert.deepEqual(validateDailyPlanContext(context), context);
assert.throws(() => validateDailyPlanContext({ ...context, day: 109 }), /valid day/);
assert.throws(() => validateDailyPlanContext({ ...context, date: "not-a-date" }), /valid plan date/);
assert.throws(() => validateDailyPlanContext({ ...context, count: 7 }), /5 or 10/);
const q = {
  stem: "Which statement best explains the relationship between collective responsibility and the survival of the Council of Ministers?",
  options: ["A", "B", "C", "D"],
  correctIndex: 1,
  concept: "Collective responsibility",
  conceptTag: "Parliamentary accountability",
  explanation: "The Council of Ministers is collectively responsible to the Lok Sabha.",
  distractorMisconceptions: ["Misconception A", "Correct concept.", "Misconception C", "Misconception D"]
};
assert.equal(validateGeneratedQuestions({ questions: [q, q, q, q, q] }, 5).length, 5);
assert.throws(() => validateGeneratedQuestions({ questions: [q] }, 5), /requested number/);
assert.throws(() => validateGeneratedQuestions({ questions: [{ ...q, options: ["A", "A", "C", "D"] }] }, 1), /malformed/);
console.log("Gemini daily concept MCQ validation tests passed.");
