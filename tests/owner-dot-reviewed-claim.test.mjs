import test from 'node:test';
import assert from 'node:assert/strict';
import {makeOwnerDotReview} from '../lib/practitioners/owner-dot-reviewed-text.mjs';
import {claimReviewedDotDelivery} from '../lib/practitioners/owner-dot-reviewed-claim.mjs';
const ownerId='12345678-1234-4234-8234-123456789abc',draftId='22345678-1234-4234-8234-123456789abc';
const claimId='32345678-1234-4234-8234-123456789abc',reference='HH-DOT-'+'C'.repeat(32);
const sender='owner@example.net',recipient='dot@example.net',actor={id:ownerId,sessionId:draftId,email:sender,ownerVerified:true};
const scope={ownerId,draftId,actorId:actor.id,sessionId:actor.sessionId,reference};
const payload={text:'Synthetic approved task'},now=1200;
const binding={enabled:true,senderVerified:true,sender,recipient,scope:'https://www.googleapis.com/auth/gmail.send',getAccessToken:async()=>{assert.fail('No mail token access during claim')}};
const config={deliveryEnabled:true,practitionerId:ownerId,sender,recipient};
function fixture(){
 let reads=0,writes=0,held=false;
 const tx=async fn=>fn({query:async(sql,p)=>{
  assert.equal(p[0],ownerId);assert.equal(p[1],reference);
  if(sql.includes('SELECT')){reads++;assert.match(sql,/FOR UPDATE/);return {rows:held?[]:[{id:draftId,payload_ciphertext:'fixture'}]}}
  writes++;assert.equal(p[2],claimId);held=true;
  return {rows:[{id:draftId,payload_ciphertext:'fixture',dot_delivery_generation:1}]};
 }});
 const run=(opts={})=>claimReviewedDotDelivery({config,actor,reference,approved:true,tx,binding,newClaimId:()=>claimId,
  openedTicket:{phase:'approve-dot-text-v1',approval:makeOwnerDotReview(scope,payload,now)},
  openPayload:async()=>payload,redactionPolicy:async()=>true,now:()=>now,...opts});
 return {run,get reads(){return reads},get writes(){return writes}};
}
test('explicit owner consent required before reading and exact sender and recipient are pinned',async()=>{
 const f=fixture();assert.equal((await f.run({approved:false})).status,'DENIED');
 assert.equal((await f.run({actor:{...actor,email:'other@example.net'}})).status,'DENIED');
 assert.equal((await f.run({binding:{...binding,recipient:'different@example.net'}})).status,'WAIT_CONFIG');
 assert.equal(f.reads,0);
});
test('substituted source, wrong session, expired approval and policy rejection never claim',async()=>{
 const f=fixture();
 assert.equal((await f.run({openPayload:async()=>({text:payload.text+' altered'})})).status,'REVIEW_REQUIRED');
 assert.equal((await f.run({actor:{...actor,sessionId:claimId}})).status,'REVIEW_REQUIRED');
 assert.equal((await f.run({now:()=>now+300000})).status,'REVIEW_REQUIRED');
 assert.equal((await f.run({redactionPolicy:async()=>false})).status,'PAYLOAD_HELD');
 assert.equal(f.writes,0);
});
test('same reviewed bytes are claimed once in the same transaction, without issuing a send',async()=>{
 const f=fixture();assert.equal((await f.run()).status,'CLAIMED');
 assert.equal((await f.run()).status,'NOT_CLAIMED');assert.equal(f.writes,1);
});
