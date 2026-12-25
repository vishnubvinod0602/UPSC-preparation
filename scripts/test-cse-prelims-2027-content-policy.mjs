import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { CSE_PRELIMS_2027_CONTENT_POLICY } from '../netlify/functions/_cse-prelims-2027.mjs';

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
