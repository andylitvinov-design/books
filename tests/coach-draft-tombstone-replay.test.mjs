import test from 'node:test'
import assert from 'node:assert/strict'
import {recoverCoachDraftOutbox,coachDraftOutboxIdentity} from '../lib/personal-coaching/protocol-draft-queue.mjs'
const ownerId='synthetic-owner'
const erased='11111111-1111-4111-8111-111111111111'
const other='22222222-2222-4222-8222-222222222222'
const op=(id,personaId,locale,revision=1)=>{const value={courseSessionId:'introductory',protocol:{id,personaId,locale,turns:[{role:'user',content:'Synthetic fixture'}]}};return {identity:coachDraftOutboxIdentity(value),revision,value}}
const store=rows=>({rows:[...rows],async list(owner){assert.equal(owner,ownerId);return [...this.rows]},async remove(owner,item){assert.equal(owner,ownerId);this.rows=this.rows.filter(x=>x!==item)}})
const fault=(code,status)=>Object.assign(Error(code),{code,status})
test('authoritative record deletion retires all queued identities for that record and clears linked drafts exactly once',async()=>{
 const outbox=store([op(erased,'mira','en',1),op(erased,'mira','en',2),op(erased,'mira','ru'),op(erased,'max','es'),op(other,'mira','en')])
 const calls=[],clears=[],childRecords=new Set([erased,other])
 const result=await recoverCoachDraftOutbox({ownerId,outbox,afterDiscard:async id=>{clears.push(id);childRecords.delete(id)},send:async(revision,value)=>{
  calls.push(value.protocol.id)
  if(value.protocol.id===erased)throw fault('MY_COACH_DRAFT_DISCARDED',410)
  assert.equal(childRecords.has(erased),false)
  return {saved:true,id:value.protocol.id,revision}
 }})
 assert.deepEqual(calls,[erased,other])
 assert.deepEqual(clears,[erased]);assert.deepEqual([...childRecords],[other])
 assert.equal(outbox.rows.length,0);assert.deepEqual(result,{recovered:1,blocked:[]})
})
test('ambiguous 410 or conflict never erases the local record or runs the deletion callback',async()=>{
 for(const error of [fault('UNAVAILABLE',410),fault('MY_COACH_DRAFT_CONFLICT',409),fault('MY_COACH_DRAFT_DISCARDED',503)]){
  const outbox=store([op(erased,'mira','en'),op(other,'mira','en')]),calls=[]
  const result=await recoverCoachDraftOutbox({ownerId,outbox,afterDiscard:()=>assert.fail('not authoritative deletion'),send:async(revision,value)=>{
   calls.push(value.protocol.id)
   if(value.protocol.id===erased)throw error
   return {saved:true,id:value.protocol.id,revision}
  }})
  assert.deepEqual(calls,[erased,other]);assert.equal(outbox.rows.length,1);assert.equal(outbox.rows[0].value.protocol.id,erased);assert.equal(result.blocked.length,1)
 }
})
test('server deletion still works for callers that have no child-store cleanup hook',async()=>{
 const outbox=store([op(erased,'mira','en'),op(erased,'max','ru')]),calls=[]
 await recoverCoachDraftOutbox({ownerId,outbox,send:async(_,value)=>{calls.push(value.protocol.id);throw fault('MY_COACH_DRAFT_DISCARDED',410)}})
 assert.deepEqual(calls,[erased]);assert.equal(outbox.rows.length,0)
})
