import assert from 'node:assert/strict';
import { withGeminiApiKey } from '../netlify/functions/_gemini-api-keys.mjs';
const entries = Array.from({length:5},(_,i)=>({key:`test-key-${i}`,keySlot:`slot-${i}`,accountLabel:`Account ${i+1}`}));
const seen=[];
const start=Date.now();
await assert.rejects(withGeminiApiKey(async(_key,index,deadline,meta)=>{
  seen.push({index,deadline,meta});
  const err=new Error('temporary timeout'); err.status=504; throw err;
},{keys:entries,label:'test',budgetMs:60000}));
assert.equal(seen.length,5,'every configured account should receive an attempt');
for(const item of seen){
  assert.ok(item.deadline>0,'each account must receive its own bounded deadline');
  assert.ok(item.meta.accountDeadline<=item.meta.sharedDeadline,'account deadline must not exceed shared deadline');
}
assert.ok(seen[0].deadline-seen[0].meta.sharedDeadline<0,'first account must not receive the entire shared deadline');
console.log('v341 fair per-account Gemini deadline regression checks passed.');
