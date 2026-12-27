import fs from 'node:fs';
import assert from 'node:assert/strict';

const api = fs.readFileSync(new URL('../netlify/functions/api.mjs', import.meta.url), 'utf8');
const gas = fs.readFileSync(new URL('../backend/apps-script/Google_Apps_Script_Backend.gs', import.meta.url), 'utf8');
const syntaxCheck = fs.readFileSync(new URL('../backend/apps-script/apps-script-syntax-check.js', import.meta.url), 'utf8');
const frontend = fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');

const apiValidation = api.match(/function validateRecord\(record\)\s*\{([\s\S]*?)\n\}/)?.[1];
assert.ok(apiValidation, 'Netlify validateRecord function must exist');
assert.match(apiValidation, /"questionbank"/, 'Netlify must allow encrypted questionbank records');
assert.match(apiValidation, /!record\.ciphertext/, 'Netlify must still require ciphertext');
assert.match(apiValidation, /!record\.iv/, 'Netlify must still require IV');
assert.match(apiValidation, /ciphertext\)\.length > 4500000/, 'Netlify must accept encrypted records up to the Apps Script 4.5 MB limit');
assert.match(gas, /String\(record\.ciphertext\)\.length>4500000/, 'Apps Script must use the same 4.5 MB limit');
assert.match(syntaxCheck, /String\(record\.ciphertext\)\.length>4500000/, 'Apps Script syntax-check fixture must mirror the production size limit');
assert.match(gas, /RECORD_CHUNK_SIZE_\s*=\s*45000/, 'Apps Script must retain chunked storage for Google Sheets cell limits');
assert.match(frontend, /gas\('saveRecord',\s*\{recordType:'questionbank',\.\.\.encrypted\}\)/, 'JSON question-bank publisher must submit encrypted questionbank record');

// Execute the exact Netlify validator to prove a realistic >90 KB encrypted payload is accepted.
const validateRecord = new Function(`${api.match(/function validateRecord\(record\)\s*\{[\s\S]*?\n\}/)[0]}; return validateRecord;`)();
assert.doesNotThrow(() => validateRecord({ recordType: 'questionbank', ciphertext: 'x'.repeat(300000), iv: 'i'.repeat(24) }), 'A 300 KB encrypted question bank must pass Netlify validation');
assert.throws(() => validateRecord({ recordType: 'questionbank', ciphertext: 'x'.repeat(4500001), iv: 'i'.repeat(24) }), /too large or invalid/, 'Payloads above 4.5 MB must remain rejected');
console.log('v281 encrypted-record size regression test passed (300 KB accepted; >4.5 MB rejected).');
