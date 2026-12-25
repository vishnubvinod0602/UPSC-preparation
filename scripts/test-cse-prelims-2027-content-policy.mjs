import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  CSE_PRELIMS_2027_CONTENT_POLICY,
  classifyCsePrelimsGsArea,
  validateCsePrelimsGsQuestionScope,
  validateCsePrelimsCsatQuestionScope
} from '../netlify/functions/_cse-prelims-2027.mjs';

assert.match(CSE_PRELIMS_2027_CONTENT_POLICY, /UPSC Civil Services Preliminary Examination 2027/i);
for (const term of ['GENERAL STUDIES PAPER I', 'History of India', 'Indian and World Geography', 'Indian Polity and Governance', 'Economic and Social Development', 'Environment, Ecology', 'General Science', 'CSAT PAPER II', 'comprehension', 'logical reasoning', 'decision-making', 'basic numeracy', 'data interpretation']) {
  assert.ok(CSE_PRELIMS_2027_CONTENT_POLICY.toLowerCase().includes(term.toLowerCase()), `Missing syllabus scope: ${term}`);
}
assert.match(CSE_PRELIMS_2027_CONTENT_POLICY, /Never label generated questions as actual PYQs/);
const gs = await readFile(new URL('../netlify/functions/_gemini-mcq.mjs', import.meta.url), 'utf8');
const csat = await readFile(new URL('../netlify/functions/_gemini-csat.mjs', import.meta.url), 'utf8');
const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');
const manifest = await readFile(new URL('../public/manifest.webmanifest', import.meta.url), 'utf8');
const miniApp = await readFile(new URL('../public/telegram-mini-app.html', import.meta.url), 'utf8');
assert.match(gs, /CSE_PRELIMS_2027_CONTENT_POLICY/);
assert.match(csat, /CSE_PRELIMS_2027_CONTENT_POLICY/);
assert.match(gs, /PYQ-STYLE practice questions, NOT actual UPSC previous-year questions/);
assert.match(html, /UPSC CSE Prelims 2027/);
assert.match(html, /actual PYQs are kept in the separate verified PYQ tracker/i);
assert.match(html, /UPSC PYQ-style Easy \(new\)/);
assert.match(manifest, /UPSC CSE Prelims 2027 Preparation Studio/);
assert.match(miniApp, /UPSC CSE PRELIMS 2027 · GS PAPER I \+ CSAT PAPER II/);
console.log('CSE Prelims 2027 website-wide content policy tests passed.');


// Every GS planner entry must resolve to the official Paper I syllabus.
assert.deepEqual(classifyCsePrelimsGsArea("Indian Polity", "Parliamentary system"), ["Indian Polity and Governance"]);
assert.deepEqual(classifyCsePrelimsGsArea("Modern Indian History", "National movement"), ["History and Indian National Movement"]);
assert.ok(classifyCsePrelimsGsArea("Current Affairs", "National and international importance").includes("Current events of national and international importance"));
assert.ok(classifyCsePrelimsGsArea("Current Affairs", "National and international importance").includes("Indian Polity and Governance"));
assert.throws(() => classifyCsePrelimsGsArea("Celebrity gossip", "Film awards trivia"), /not mapped to the UPSC CSE Prelims 2027 GS Paper I syllabus/);

const polityQuestion = {
  stem: "Which statement best explains collective responsibility of the Council of Ministers to Parliament?",
  concept: "Collective responsibility",
  conceptTag: "Parliamentary accountability",
  syllabusArea: "Indian Polity and Governance",
  explanation: "The Council of Ministers remains collectively responsible to the elected legislature under the constitutional framework."
};
assert.equal(validateCsePrelimsGsQuestionScope([polityQuestion], "Indian Polity", "Parliamentary system").validatedCount, 1);
assert.throws(() => validateCsePrelimsGsQuestionScope([{...polityQuestion, syllabusArea:"Economic and Social Development"}], "Indian Polity", "Parliamentary system"), /no valid syllabusArea tag/);
assert.throws(() => validateCsePrelimsGsQuestionScope([{...polityQuestion, stem:"Which film received an award?", concept:"Celebrity gossip", conceptTag:"Film awards", syllabusArea:"History and Indian National Movement", explanation:"A sports result unrelated to public administration."}], "Indian Polity", "Parliamentary system"), /no valid syllabusArea tag/);
assert.equal(validateCsePrelimsCsatQuestionScope([{section:"Passage Comprehension"},{section:"Logical Reasoning"},{section:"Quantitative Aptitude"}]), true);
assert.throws(() => validateCsePrelimsCsatQuestionScope([{section:"Banking Awareness"}]), /CSAT content must map/);

// All active model-generation modules must import and apply the shared examination policy.
assert.match(gs, /validateCsePrelimsGsQuestionScope/);
assert.match(csat, /validateCsePrelimsCsatQuestionScope/);
assert.match(gs, /CSE_PRELIMS_2027_CONTENT_POLICY/);
assert.match(csat, /CSE_PRELIMS_2027_CONTENT_POLICY/);


const appsScript = await readFile(new URL('../backend/apps-script/Google_Apps_Script_Backend.gs', import.meta.url), 'utf8');
const api = await readFile(new URL('../netlify/functions/api.mjs', import.meta.url), 'utf8');
assert.match(appsScript, /function auditCsePrelimsStoredContent_\(/);
assert.match(appsScript, /action==="auditCsePrelimsStoredContent"/);
assert.match(appsScript, /requireAdmin_\(user\)/);
assert.match(appsScript, /No stored rows were changed/);
assert.match(api, /action === "auditCsePrelimsStoredContent"/);
assert.match(api, /requireAdmin\(event\)/);
assert.match(api, /appsScript\("auditCsePrelimsStoredContent"/);

// Static shell and Telegram Mini App must consistently identify the 2027 examination.
assert.match(html, /Dedicated UPSC Civil Services Preliminary Examination 2027 preparation workspace/);
assert.match(miniApp, /UPSC CSE PRELIMS 2027/);
