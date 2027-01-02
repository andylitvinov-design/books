import test from 'node:test';
import assert from 'node:assert/strict';
import {previewOwnerDotReview} from '../lib/practitioners/owner-dot-review-preview.mjs';
import {verifyOwnerDotReview} from '../lib/practitioners/owner-dot-reviewed-text.mjs';

const ownerId='12345678-1234-4234-8234-123456789abc',draftId='22345678-1234-4234-8234-123456789abc';
const reference='HH-DOT-'+'C'.repeat(32), sender='owner@example.test';
const config={reviewEnabled:true,sender,practitionerId:ownerId},actor={id:ownerId,sessionId:draftId,email:sender,ownerVerified:true};
const payload={text:'Prepare the authorized test draft'};
const now=1000;
function fixture(extra={}){
 let calls=0,box=null;
 const opts={config,actor,reference,now,tx:fn=>fn({query:async(sql,params)=>{
  calls++;assert.deepEqual(params,[ownerId,reference]);assert.match(sql,/chosen_target='dots' AND kind='text'/);
  assert.match(sql,/dot_delivery_generation=0/);assert.match(sql,/expires_at>now\(\)/);
  return {rows:[{id:draftId,payload_ciphertext:'opaque fixture'}]};
 }}),openPayload:async (value,key)=>{assert.equal(value,'opaque fixture');assert.equal(key,draftId);return payload},
 sealTicket:async v=>{box=v;return 'sealed-cookie-fixture'},...extra};
 return {run:()=>previewOwnerDotReview(opts),get calls(){return calls},get box(){return box}};
}
test('review feature disabled or wrong admin refuses before reaching database',async()=>{
 for(const overrides of [{config:{...config,reviewEnabled:false}},{actor:{...actor,email:'other@example.test'}},{actor:{...actor,ownerVerified:false}},{reference:'untrusted'}]){
  const f=fixture(overrides);assert.equal((await f.run()).status,'DENIED');assert.equal(f.calls,0);
 }
});
test('preview returns safe exact text and an opaque ticket, without exposing draft provenance',async()=>{
 const f=fixture(), r=await f.run();
 assert.deepEqual(r,{status:'REVIEW_READY',text:payload.text,cookie:'sealed-cookie-fixture',expiresAt:now+300000});
 assert.equal(JSON.stringify(f.box).includes(payload.text),false);
 assert.equal(verifyOwnerDotReview({ownerId,draftId,actorId:actor.id,sessionId:actor.sessionId,reference},payload,f.box.approval,now+1),payload.text);
});
test('ambiguous rows, unavailable storage and non-executable draft fail without authorization ticket',async()=>{
 for(const extra of [{tx:fn=>fn({query:async()=>({rows:[{},{}]})})},{tx:async()=>{throw Error('fixture')}},{openPayload:async()=>({text:'Пилот. Не выполнять'})}]){
  const f=fixture(extra);assert.deepEqual(await f.run(),{status:'UNAVAILABLE'});assert.equal(f.box,null);
 }
});
