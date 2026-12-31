import fs from 'node:fs';
import assert from 'node:assert/strict';
const html=fs.readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
assert.match(html,/adminResetDailyCsat/);
assert.match(html,/async function adminResetDailyCsatTest\(\)/);
assert.match(html,/published question bank and saved historical attempts will NOT be deleted/);
assert.match(html,/renderedCount!==dailyCsatChallenge\.questions\.length/);
assert.match(html,/\['Quantitative Aptitude','Basic Numeracy','Numeracy'\]/);
console.log('v370 Daily CSAT reset and complete-question visibility checks passed');
