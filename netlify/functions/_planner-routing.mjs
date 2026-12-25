/** Canonical planner routing. Explicit subject identifiers take precedence over display labels. */
const CSAT_SUBJECT_CODES = new Set([
  "csat", "csat_paper_ii", "csat-paper-ii", "upsc_csat", "upsc-csat", "paper_ii_csat"
]);
const CSAT_SUBJECT_ALIASES = new Set([
  "csat",
  "csat mcq concept",
  "csat paper ii",
  "csat paper 2",
  "general studies paper ii",
  "general studies paper 2",
  "civil services aptitude test",
  "upsc civil services aptitude test",
  "csat quantitative aptitude",
  "csat reasoning comprehension",
  "csat logical reasoning",
  "csat decision making",
  "csat comprehension and reasoning",
  "csat reading comprehension and logical reasoning"
]);
export function normalizePlannerSubject(value) {
  return String(value || "").normalize("NFKC").toLowerCase()
    .replace(/[–—]/g, "-").replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
}
function normalizeSubjectCode(value) {
  return String(value || "").normalize("NFKC").trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
}
export function isCsatPlannerDay(planOrSubject) {
  if (typeof planOrSubject === "object" && planOrSubject !== null) {
    const plan = planOrSubject;
    const explicitCode = plan.subjectCode ?? plan.subjectId ?? plan.canonicalSubject ?? plan.subjectKey;
    if (explicitCode !== undefined && explicitCode !== null && String(explicitCode).trim()) {
      return CSAT_SUBJECT_CODES.has(normalizeSubjectCode(explicitCode));
    }
    return CSAT_SUBJECT_ALIASES.has(normalizePlannerSubject(plan.subject));
  }
  return CSAT_SUBJECT_ALIASES.has(normalizePlannerSubject(planOrSubject));
}
export function csatBankMode(planOrSubject) {
  return isCsatPlannerDay(planOrSubject) ? "full" : "mini";
}
