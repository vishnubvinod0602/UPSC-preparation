import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
const source=fs.readFileSync("backend/apps-script/Google_Apps_Script_Backend.gs","utf8");
const a=source.indexOf("function geminiMcqCanonicalCategory_");
const b=source.indexOf("function readDailyMcqBatch_",a);
assert.ok(a>=0&&b>a,"category-based mix helpers must exist");
const sandbox={};
vm.runInNewContext(source.slice(a,b),sandbox);
const questions=[
  ...Array.from({length:2},()=>({difficulty:"HARD",upscCategory:"EASY"})),
  ...Array.from({length:2},()=>({difficulty:"EASY",upscCategory:"HARD"})),
  ...Array.from({length:2},()=>({difficulty:"UPSC-level",upscCategory:"UPSC PYQ EASY"})),
  ...Array.from({length:2},()=>({difficulty:"UPSC-level",upscCategory:"UPSC PYQ HARD"})),
  ...Array.from({length:2},()=>({difficulty:"UPSC-level",upscCategory:"UPSC 2027 EXPECTED LEVEL"})),
];
const mix=sandbox.geminiMcqSetDifficultyCounts_(questions);
assert.deepEqual(JSON.parse(JSON.stringify(mix)),{Easy:2,Hard:2,"UPSC-level":6});
const invalid=sandbox.geminiMcqSetDifficultyCounts_([{upscCategory:"OTHER"}]);
assert.deepEqual(JSON.parse(JSON.stringify(invalid)),{Easy:0,Hard:0,"UPSC-level":0});
assert.match(source,/const mix=geminiMcqSetDifficultyCounts_\(claimedQuestions\)/);
assert.match(source,/const categoryDerivedMix=geminiMcqSetDifficultyCounts_\(questions\)/);
console.log("v357 GS student set category-derived mix regression: passed");
