import assert from "node:assert/strict";
import { validateCsePrelimsGsQuestionScope } from "../netlify/functions/_cse-prelims-2027.mjs";
const good={stem:"Which constitutional constitutional principle governs how Parliament and State legislatures distribute legislative powers under federalism?",concept:"Federalism",conceptTag:"Legislative relations",syllabusArea:"Indian Polity and Governance",explanation:"Federalism distributes legislative authority between levels of government. The constitutional lists define the respective fields and the residuary arrangement.",};
assert.equal(validateCsePrelimsGsQuestionScope([good],"Indian Polity","Federalism").validatedCount,1);
assert.throws(()=>validateCsePrelimsGsQuestionScope([{...good,syllabusArea:"Environment, Ecology, Biodiversity and Climate Change"}],"Indian Polity","Federalism"),/no valid syllabusArea|does not demonstrate a clear connection/);
assert.throws(()=>validateCsePrelimsGsQuestionScope([{...good,explanation:"Yes."}],"Indian Polity","Federalism"),/teaching-quality explanation/);
console.log("v302 syllabus quality tests passed");
