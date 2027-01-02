import {createHash,timingSafeEqual} from 'node:crypto';

const REFERENCE=/^HH-DOT-[A-F0-9]{32}$/;
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const DIGEST=/^[a-f0-9]{64}$/;
const MAX_APPROVAL_AGE_MS=5*60*1000;
const UNSAFE_VIEW=/[\u0000-\u0008\u000b\u000c\u000e-\u001f\p{Cf}]/u;
const NO_EXECUTE=/(?:не\s+(?:выполня(?:ть|й|йте)|исполня(?:ть|й|йте)|запуска(?:ть|й|йте))|\b(?:do\s+not|don['’]t|never)\s+(?:execute|run|perform)\b)/iu;
const hash=(domain,...parts)=>createHash('sha256').update(JSON.stringify([domain,...parts])).digest('hex');
const equalDigest=(a,b)=>typeof a==='string'&&DIGEST.test(a)&&timingSafeEqual(Buffer.from(a,'hex'),Buffer.from(b,'hex'));
const scoped=o=>o&&[o.ownerId,o.draftId,o.actorId,o.sessionId].every(x=>typeof x==='string'&&UUID.test(x))&&
 typeof o.reference==='string'&&REFERENCE.test(o.reference);

export function selectOwnerDotText(payload){
 // Decrypted from original Telegram intake. Never serialize an attachment or envelope.
 if(!payload||Object.getPrototypeOf(payload)!==Object.prototype||Reflect.ownKeys(payload).length!==1||
    !Object.hasOwn(payload,'text')||typeof payload.text!=='string')return null;
 const t=payload.text;
 if(t.length<6||t.length>2000||t!==t.trim()||UNSAFE_VIEW.test(t)||
    NO_EXECUTE.test(t.normalize('NFKC')))return null;
 return t;
}

const textDigest=(o,text)=>hash('hh-dots-reviewed-text-v1',o.ownerId,o.draftId,o.reference,o.actorId,o.sessionId,text);

// A route may mint this ticket only after a verified owner reviewed this exact text.
// Must be AEAD sealed by the caller; never accept an unsigned ticket from a request.
export function makeOwnerDotReview(scope,payload,now=Date.now()){
 const text=selectOwnerDotText(payload);
 if(!scoped(scope)||text===null||!Number.isSafeInteger(now)||now<0||now>Number.MAX_SAFE_INTEGER-MAX_APPROVAL_AGE_MS)return null;
 return {version:1,digest:textDigest(scope,text),createdAt:now,expiresAt:now+MAX_APPROVAL_AGE_MS};
}

// This does not authenticate a session or authorize sending. It binds a verified,
// opened ticket to the exact current route identity and input; DB CAS controls sending.
export function verifyOwnerDotReview(scope,payload,ticket,now=Date.now()){
 const text=selectOwnerDotText(payload);
 if(!scoped(scope)||text===null||!Number.isSafeInteger(now)||ticket?.version!==1||
    !Number.isSafeInteger(ticket.createdAt)||!Number.isSafeInteger(ticket.expiresAt)||
    ticket.expiresAt-ticket.createdAt!==MAX_APPROVAL_AGE_MS||
    now<ticket.createdAt||now>=ticket.expiresAt||!equalDigest(ticket.digest,textDigest(scope,text)))return null;
 return text;
}
