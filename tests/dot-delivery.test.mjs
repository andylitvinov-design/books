import {dotMailTextDigest} from '../lib/practitioners/owner-dot-mail-digest.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {claimDotDelivery,deliverDotClaim,acknowledgeDotDelivery,reconcileDotSent,cancelUnsentDotDelivery,dotRfcMessageId,buildDotMessage} from '../lib/practitioners/owner-dot-delivery.mjs';
const ref='HH-DOT-'+'A'.repeat(32),ownerId='12345678-1234-4234-8234-123456789abc',claimId='22345678-1234-4234-8234-123456789abc';
const binding={enabled:true,senderVerified:true,scope:'https://www.googleapis.com/auth/gmail.send',sender:'owner@example.com',recipient:'director@example.net',getAccessToken:async()=> 'fake-test-token-only-123'};
const messageId='message001',threadId='thread001';
function harness(){
 let state='registered',ciphertext='encrypted synthetic-only',n=0,reads=0,armedDigest,inbound=false;
 const db={query:async(sql,args)=>{
  reads++;
  if(args[0]!==ownerId||args[1]!==ref)return {rows:[]};
  if(sql.includes("SET dot_delivery_state='claimed'")&&state==='registered'){state='claimed';return {rows:[{id:claimId,payload_ciphertext:ciphertext,dot_delivery_generation:1}]};}
  if(sql.includes("SET dot_delivery_state='send_unknown'")&&state==='claimed'){armedDigest=args[3];state='send_unknown';return {rows:[{dot_reference:ref}]};}
  if(sql.includes('SET dot_delivery_state=$4')&&state==='send_unknown'){state=args[3];return {rows:[{dot_delivery_state:state}]};}
  if(sql.includes("SET dot_delivery_state='email_sent'")&&state==='send_unknown'){state='email_sent';return {rows:[{dot_delivery_state:state}]};}
  if(sql.includes("SET dot_delivery_state='dot_ack'")&&state==='email_sent'&&args[2]===threadId&&args[3]!==messageId&&inbound&&sql.includes('dot_delivery_inbound_sha256 IS NOT NULL')){state='dot_ack';ciphertext=null;return {rows:[{dot_delivery_state:state}]};}
  if(sql.includes("SET dot_delivery_state='cancelled'")&&['registered','claimed'].includes(state)){state='cancelled';ciphertext=null;return {rows:[{dot_delivery_state:state}]};}
  return {rows:[]};
 }};
 const tx=async fn=>fn(db);
 const fetcher=async(url,req)=>{n++;assert.equal(url,'https://gmail.googleapis.com/gmail/v1/users/me/messages/send');assert.equal(req.redirect,'error');return {ok:true,json:async()=>({id:messageId,threadId})};};
 const claim=()=>claimDotDelivery(db,{reference:ref,ownerId,claimId,binding});
 const deliver=(claim,overrides={})=>deliverDotClaim({tx,ownerId,claim,binding,openPayload:async()=> 'Prepare the approved feature',redactionPolicy:async()=>true,fetcher,...overrides});
 return {db,tx,claim,deliver,simulateRecordedInbound:()=>{inbound=true},get calls(){return n},get armedDigest(){return armedDigest},get reads(){return reads},get state(){return state},get ciphertext(){return ciphertext}};
}
test('disabled or unbound Gmail never touches DB or network',async()=>{const h=harness();assert.equal((await claimDotDelivery(h.db,{reference:ref,ownerId,claimId,binding:{...binding,enabled:false}})).status,'WAIT_CONFIG');assert.equal(h.reads,0);});
test('one durable claim and one send even with replay',async()=>{const h=harness(),c=await h.claim();assert.equal((await h.claim()).status,'NOT_CLAIMED');assert.equal((await h.deliver(c)).status,'email_sent');assert.equal((await h.deliver(c)).status,'RECONCILE');assert.equal(h.calls,1);});
test('unknown send outcome is irreversible, no auto resend',async()=>{const h=harness(),c=await h.claim();let n=0;const fetcher=async()=>{n++;throw Error('timeout')};assert.equal((await h.deliver(c,{fetcher})).status,'send_unknown');assert.equal((await h.deliver(c,{fetcher})).status,'RECONCILE');assert.equal(n,1);});
test('ambiguous commit before provider never sends',async()=>{const h=harness(),c=await h.claim();assert.equal((await h.deliver(c,{tx:async fn=>{await fn(h.db);throw Error('unknown commit')}})).status,'RECONCILE');assert.equal(h.calls,0);});
test('private payload denied and no ciphertext exposed via outcome',async()=>{const h=harness(),c=await h.claim();assert.equal((await h.deliver(c,{openPayload:async()=> 'Send to client@example.com'})).status,'PAYLOAD_HELD');assert.equal(h.calls,0);assert.equal(h.state,'claimed');});
test('exact authenticated ACK only erases ciphertext after sent',async()=>{const h=harness(),c=await h.claim();await h.deliver(c);const receipt={verifiedSender:true,authenticated:true,freshInbound:true,exactAck:ref,inReplyTo:dotRfcMessageId(ref),messageId:'reply0001',threadId,receivedAt:Date.now()};assert.equal((await acknowledgeDotDelivery(h.db,{reference:ref,ownerId,receipt:{...receipt,authenticated:false}})).status,'ACK_REJECTED');assert.equal((await acknowledgeDotDelivery(h.db,{reference:ref,ownerId,receipt:{...receipt,threadId:'wrong0001'}})).status,'STALE_OR_UNCONFIRMED');assert.ok(h.ciphertext);assert.equal((await acknowledgeDotDelivery(h.db,{reference:ref,ownerId,receipt})).status,'STALE_OR_UNCONFIRMED');h.simulateRecordedInbound();assert.equal((await acknowledgeDotDelivery(h.db,{reference:ref,ownerId,receipt})).status,'dot_ack');assert.equal(h.ciphertext,null);});
test('SENT reconciliation requires unique verified exact message',async()=>{const h=harness(),c=await h.claim();await h.deliver(c,{fetcher:async()=>({ok:false})});const receipt={verifiedSent:true,matchCount:2,rfcMessageId:dotRfcMessageId(ref),messageId,threadId};assert.equal((await reconcileDotSent(h.db,{reference:ref,ownerId,receipt})).status,'RECONCILE');assert.equal((await reconcileDotSent(h.db,{reference:ref,ownerId,receipt:{...receipt,matchCount:1}})).status,'email_sent');});
test('owner cancel before claim or while held erases ciphertext and rejects replay',async()=>{
 const h=harness();assert.equal((await cancelUnsentDotDelivery(h.db,{reference:ref,ownerId})).status,'cancelled');assert.equal(h.ciphertext,null);
 const j=harness(),c=await j.claim();
 const invalid={...binding,getAccessToken:async()=>{throw Error('revoked')}};
 assert.equal((await j.deliver(c,{binding:invalid})).status,'WAIT_CONFIG');
 assert.equal((await cancelUnsentDotDelivery(j.db,{reference:ref,ownerId})).status,'cancelled');
 assert.equal(j.ciphertext,null);
 assert.equal((await j.claim()).status,'NOT_CLAIMED');
 assert.equal((await j.deliver(c)).status,'RECONCILE');assert.equal(j.calls,0);
});
test('once armed, even an ambiguous provider send cannot be cancelled or repeated',async()=>{
 const h=harness(),c=await h.claim();let calls=0;
 const fetcher=async()=>{
  calls++;
  assert.equal((await cancelUnsentDotDelivery(h.db,{reference:ref,ownerId})).status,'CANCELLATION_UNCONFIRMED');
  throw Error('provider response lost');
 };
 assert.equal((await h.deliver(c,{fetcher})).status,'send_unknown');
 assert.equal((await h.deliver(c,{fetcher})).status,'RECONCILE');assert.equal(calls,1);
});
test('fixed recipient, RFC message ID, no CRLF injection or broad scope',()=>{const m=buildDotMessage({reference:ref,text:'Approved synthetic task',binding,redactionApproved:true});assert.match(Buffer.from(m.raw,'base64url').toString(),/To: director@example.net/);assert.throws(()=>buildDotMessage({reference:ref,text:'Approved task',binding:{...binding,recipient:'director@example.net\r\nCc: another@example.com'},redactionApproved:true}));assert.throws(()=>buildDotMessage({reference:ref,text:'Approved task',binding:{...binding,scope:'https://mail.google.com/'},redactionApproved:true}));});
test('failed credential refresh does not consume send permit; same claim can proceed after credential repair',async()=>{const h=harness(),c=await h.claim();const invalid={...binding,getAccessToken:async()=>{throw Error('revoked')}};assert.equal((await h.deliver(c,{binding:invalid})).status,'WAIT_CONFIG');assert.equal(h.state,'claimed');assert.equal(h.calls,0);assert.equal((await h.deliver(c)).status,'email_sent');assert.equal(h.calls,1)});

test('both claim and committed pre-send permission require an unexpired queue item',async()=>{
 const {readFile}=await import('node:fs/promises')
 const text=await readFile(new URL('../lib/practitioners/owner-dot-delivery.mjs',import.meta.url),'utf8')
 assert.match(text,/kind='text'[\s\S]{0,140}expires_at>now\(\)/)
 assert.match(text,/dot_delivery_state='claimed' AND dot_delivery_generation=1 AND expires_at>now\(\)[\s\S]{0,130}dot_delivery_armed_at IS NULL RETURNING dot_reference/)
})

test('the committed digest matches the actual outgoing canonical MIME body',async()=>{
 const h=harness(),c=await h.claim();
 const out=await h.deliver(c,{openPayload:async()=> 'Approved synthetic text\r\nSecond line',fetcher:async(_url,request)=>{
  const raw=Buffer.from(JSON.parse(request.body).raw,'base64url').toString();
  const encoded=raw.slice(raw.indexOf('\r\n\r\n')+4);
  const body=Buffer.from(encoded,'base64').toString();
  assert.match(h.armedDigest,/^[a-f0-9]{64}$/);
  assert.equal(h.state,'send_unknown');
  assert.equal(h.armedDigest,dotMailTextDigest(body));
  assert.notEqual(h.armedDigest,dotMailTextDigest(body+' changed'));
  return {ok:true,json:async()=>({id:messageId,threadId})};
 }});
 assert.equal(out.status,'email_sent');
});
