import test from 'node:test';
import assert from 'node:assert/strict';
import {makeOwnerDotReview,verifyOwnerDotReview,selectOwnerDotText} from '../lib/practitioners/owner-dot-reviewed-text.mjs';

const id='12345678-1234-4234-8234-123456789abc',alt='22345678-1234-4234-8234-123456789abc';
const scope={ownerId:id,draftId:id,actorId:id,sessionId:id,reference:'HH-DOT-'+'A'.repeat(32)};
const text={text:'Пример поручения для проверки'};
const at=1000000;

test('only the original plain text draft can be reviewed, never voice or a whole envelope',()=>{
 assert.equal(selectOwnerDotText(text),text.text);
 for(const p of ['text',{note:{}},{text:text.text,file:'file'},{text:'  Пример поручения  '},{text:'Пример\u202E задачи'}])
  assert.equal(selectOwnerDotText(p),null);
});
test('an explicit no-execution marker cannot be converted to an ordinary task',()=>{
 for(const s of ['Проверка — не выполнять','Тест: не исполняйте','Инструкция: НЕ ЗАПУСКАТЬ','Delivery smoke: do not run'])
  assert.equal(makeOwnerDotReview(scope,{text:s},at),null);
});
test('owner review does not store raw content and binds all owner/session/draft/receipt fields plus exact bytes',()=>{
 const t=makeOwnerDotReview(scope,text,at);
 assert.equal(JSON.stringify(t).includes(text.text),false);
 assert.equal(verifyOwnerDotReview(scope,text,t,at+1),text.text);
 for(const key of ['ownerId','draftId','actorId','sessionId'])
  assert.equal(verifyOwnerDotReview({...scope,[key]:alt},text,t,at+1),null);
 assert.equal(verifyOwnerDotReview({...scope,reference:'HH-DOT-'+'B'.repeat(32)},text,t,at+1),null);
 assert.equal(verifyOwnerDotReview(scope,{text:text.text+'.'},t,at+1),null);
});
test('stale, premature or malformed trusted tickets fail closed',()=>{
 const t=makeOwnerDotReview(scope,text,at);
 assert.equal(verifyOwnerDotReview(scope,text,t,t.expiresAt),null);
 assert.equal(verifyOwnerDotReview(scope,text,t,at-1),null);
 assert.equal(verifyOwnerDotReview(scope,text,{...t,digest:'invalid'},at),null);
 assert.equal(verifyOwnerDotReview(scope,text,{...t,expiresAt:t.expiresAt+1},at),null);
});
