import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const ui = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');
const api = await readFile(new URL('../netlify/functions/api.mjs', import.meta.url), 'utf8');
const sw = await readFile(new URL('../public/sw.js', import.meta.url), 'utf8');
const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));

assert.match(ui, /function escapeHtml\(value\)/, 'diagnostics must define its HTML escaping helper');
assert.match(ui, /replace\(\/\[&<>"'\]\/g/, 'diagnostic HTML escaping must cover HTML metacharacters');
assert.match(ui, /groups\.map\(group=>`<div style="margin-top:14px"><div class="section-kicker">\$\{escapeHtml\(group\)\}/, 'diagnostic report must escape category labels');
assert.match(ui, /No Gemini API accounts are configured/, 'empty Gemini pool must be reported in the UI');
assert.match(ui, /0\/\$\{d\.results\.length\} accounts passed/, 'all-failed Gemini accounts must be shown as diagnostic results, not transport errors');

const start = api.indexOf('if (action === "diagnoseGeminiAccounts")');
const end = api.indexOf('if (action === "auditCsePrelimsStoredContent")', start);
assert.ok(start >= 0 && end > start, 'Gemini diagnostic endpoint block must exist');
const block = api.slice(start, end);
assert.match(block, /ok:\s*true/, 'diagnostic endpoint must report successful execution even if all credentials fail');
assert.match(block, /diagnosticPassed:\s*accounts\.length\s*>\s*0\s*&&\s*results\.some\(item\s*=>\s*item\.ok\)/, 'credential health must be reported separately from endpoint success');
assert.match(block, /\bresults\s*\n?\s*}/, 'per-account results must always be returned');
assert.match(pkg.version,/^1\.0\.\d+$/);
assert.match(sw, /upsc-studio-shell-v379/);
console.log('v325 diagnostics runtime regression tests passed.');
