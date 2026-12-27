import fs from 'node:fs';
import assert from 'node:assert/strict';

const api = fs.readFileSync(new URL('../netlify/functions/api.mjs', import.meta.url), 'utf8');
const gas = fs.readFileSync(new URL('../backend/apps-script/Google_Apps_Script_Backend.gs', import.meta.url), 'utf8');
const frontend = fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');

const apiValidation = api.match(/function validateRecord\(record\)\s*\{([\s\S]*?)\n\}/)?.[1];
assert.ok(apiValidation, 'Netlify validateRecord function must exist');
assert.match(apiValidation, /"questionbank"/, 'Netlify must allow encrypted questionbank records');
assert.match(apiValidation, /!record\.ciphertext/, 'Netlify must still require ciphertext');
assert.match(apiValidation, /!record\.iv/, 'Netlify must still require IV');
assert.match(gas, /ALLOWED_RECORD_TYPES\s*=\s*\[[^\]]*"questionbank"/, 'Apps Script must allow questionbank records');
assert.match(frontend, /gas\('saveRecord',\s*\{recordType:'questionbank',\.\.\.encrypted\}\)/, 'JSON question-bank publisher must submit encrypted questionbank record');
console.log('v280 questionbank save validation regression test passed.');
