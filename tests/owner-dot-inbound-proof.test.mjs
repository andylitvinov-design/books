import test from 'node:test';
import assert from 'node:assert/strict';
import {dotRfcMessageId} from '../lib/practitioners/owner-dot-delivery.mjs';
import {dotMailTextDigest,verifyDotInboundReceipt} from '../lib/practitioners/owner-dot-inbound-proof.mjs';

const reference='HH-DOT-'+'E'.repeat(32), sender='fixture@example.com',recipient='dot@example.net';
const body='Task '+reference+'\nACK '+reference+'\n\nSynthetic approved receipt body.';
const expected={reference,purpose:'telegram_owner_delivery',sendRecorded:true,sender,recipient,
 inboxId:'fixture-inbox-one',sentAt:2000,expiresAt:7000,textDigest:dotMailTextDigest(body)};
const mail={complete:true,attachmentCount:0,trusted:{surface:'dot_email',senderIsOwner:true,authenticatedSenderAddress:sender,inboxId:'fixture-inbox-one'},
 originalRecipient:recipient,eventId:'fixture-event-001',receivedAt:3000,subject:'Holistic House '+reference,rfcMessageId:dotRfcMessageId(reference),originalPlainText:body};
const verify=(m=mail,e=expected,now=4000)=>verifyDotInboundReceipt({expected:e,mail:m,now});

test('only the fresh correlated independent receipt yields a stable, redacted proof',()=>{
 const p=verify();assert.equal(p.status,'DOT_INBOUND_VERIFIED');assert.equal(p.reference,reference);
 assert.match(p.receiptDigest,/^[a-f0-9]{64}$/);
 assert.deepEqual(p,verify({...mail,originalPlainText:body.replace(/\n/g,'\r\n')+'\r\n'}));
 for(const bad of [sender,recipient,mail.eventId,expected.inboxId,'Synthetic approved receipt'])assert.equal(JSON.stringify(p).includes(bad),false);
});
test('signed owner context cannot be supplied by From or Reply-To, nor reused across inboxes',()=>{
 for(const trusted of [{...mail.trusted,authenticatedSenderAddress:null},{...mail.trusted,senderIsOwner:false},
  {...mail.trusted,authenticatedSenderAddress:'somebody-else@example.com'},{...mail.trusted,inboxId:'different-inbox'},
  {...mail.trusted,surface:'unverified-webhook'}])assert.equal(verify({...mail,from:sender,replyTo:sender,trusted}),null);
});
test('quotes, stale or future receipt, mismatched subject/id or content are never counted',()=>{
 for(const changes of [{complete:false},{attachmentCount:1},{receivedAt:1999},{receivedAt:4001},
 {originalRecipient:'other@example.net'},{rfcMessageId:'<other@example.net>'},{subject:'Re: '+mail.subject},
 {originalPlainText:'> '+body},{originalPlainText:body+' changed'}])assert.equal(verify({...mail,...changes}),null);
 assert.equal(verify(mail,{...expected,sendRecorded:false}),null);
 assert.equal(verify(mail,{...expected,purpose:'historical_test'}),null);
});
test('receipt expiration is exclusive, matching the durable record gate',()=>{
 const now=expected.expiresAt+1;
 assert.equal(verify({...mail,receivedAt:expected.expiresAt-1},expected,now)?.status,'DOT_INBOUND_VERIFIED');
 assert.equal(verify({...mail,receivedAt:expected.expiresAt},expected,now),null);
 assert.equal(verify({...mail,receivedAt:expected.expiresAt+1},expected,now),null);
});
