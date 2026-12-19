import {createHash,timingSafeEqual} from 'node:crypto';
import {dotCanonicalMailText} from './owner-dot-mail-digest.mjs';
export {dotCanonicalMailText,dotMailTextDigest} from './owner-dot-mail-digest.mjs';
import {dotRfcMessageId} from './owner-dot-delivery.mjs';

const REF=/^HH-DOT-[A-F0-9]{32}$/;
const EMAIL=/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;
const HASH=/^[a-f0-9]{64}$/;
const EVENT=/^[a-z0-9_-]{10,128}$/i;
const sameMailbox=(a,b)=>typeof a==='string'&&typeof b==='string'&&EMAIL.test(a)&&EMAIL.test(b)&&a.toLowerCase()===b.toLowerCase();
const withinInt=v=>Number.isSafeInteger(v)&&v>0;
const exactHash=(value,expected)=>typeof expected==='string'&&HASH.test(expected)&&timingSafeEqual(value,Buffer.from(expected,'hex'));

// Only for a private worker consuming the authenticated Dot Email connector.
// 'trusted' and the exact, complete original envelope must come from that
// connector, never from a body, forwarded quote, public webhook JSON or
// Gmail From/Reply-To headers. This is receipt evidence, not authorization,
// ACK dispatch, execution approval, or a publicly callable endpoint.
export function verifyDotInboundReceipt({expected,mail,now=Date.now()}={}){
 const reference=expected?.reference;
 if(typeof reference!=='string'||!REF.test(reference)||expected?.purpose!=='telegram_owner_delivery'||
    expected?.sendRecorded!==true||!withinInt(expected.sentAt)||!withinInt(expected.expiresAt)||
    expected.expiresAt<=expected.sentAt||!withinInt(now)||
    !mail||mail.complete!==true||mail.attachmentCount!==0||mail.trusted?.surface!=='dot_email'||
    mail.trusted?.senderIsOwner!==true||typeof expected.inboxId!=='string'||expected.inboxId!==mail.trusted.inboxId||
    !sameMailbox(mail.trusted.authenticatedSenderAddress,expected.sender)||
    !sameMailbox(mail.originalRecipient,expected.recipient)||
    typeof mail.eventId!=='string'||!EVENT.test(mail.eventId)||
    !withinInt(mail.receivedAt)||mail.receivedAt<expected.sentAt||mail.receivedAt>=expected.expiresAt||mail.receivedAt>now||
    mail.subject!=='Holistic House '+reference||mail.rfcMessageId!==dotRfcMessageId(reference))return null;
 const text=dotCanonicalMailText(mail.originalPlainText);
 if(text===null||!text.startsWith('Task '+reference+'\nACK '+reference+'\n\n'))return null;
 if(!exactHash(createHash('sha256').update(text,'utf8').digest(),expected.textDigest))return null;
 // No raw text, private mailbox identifiers, or executable actions leave verifier.
 return Object.freeze({status:'DOT_INBOUND_VERIFIED',reference,receivedAt:mail.receivedAt,
  receiptDigest:createHash('sha256').update(JSON.stringify(['dot-inbound-v1',reference,mail.eventId])).digest('hex')});
}
