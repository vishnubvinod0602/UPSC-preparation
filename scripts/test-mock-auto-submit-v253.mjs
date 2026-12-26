import fs from "node:fs";
import assert from "node:assert/strict";
const html = fs.readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
assert.match(html, /function updateAuthenticPyqClock\(\)/);
assert.match(html, /activeAuthenticPyqMock\.expirySubmissionStarted/);
assert.match(html, /submitAuthenticPyqMock\(true\)/);
assert.match(html, /async function submitAuthenticPyqMock\(forceExpiry=false\)/);
assert.match(html, /if\(!forceExpiry && Date\.now\(\)>Number\(activeAuthenticPyqMock\.deadlineAt\)\)/);
console.log("v253 mock timer auto-submit regression checks passed.");
