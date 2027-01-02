import test from 'node:test'
import assert from 'node:assert/strict'
import {recoverCoachDraftOutbox,coachDraftOutboxIdentity} from '../lib/personal-coaching/protocol-draft-queue.mjs'

const ownerId='synthetic-owner'
const first='11111111-1111-4111-8111-111111111111',second='22222222-2222-4222-8222-222222222222'
const operation=id=>{
 const value={courseSessionId:'introductory',protocol:{id,personaId:'mira',locale:'en',turns:[{role:'user',content:'Synthetic'}]}}
 return {identity:coachDraftOutboxIdentity(value),revision:1,value}
}
function fixture(rows){
 return {rows:[...rows],async list(owner){assert.equal(owner,ownerId);return [...this.rows]},async remove(owner,op){assert.equal(owner,ownerId);this.rows=this.rows.filter(row=>row!==op)}}
}
const revokeCases=[{status:401,code:'AUTH_REQUIRED'},{status:403,code:'ACCESS_DENIED'},{code:'ACCOUNT_CHANGED'},{code:'ACCOUNT_REVOKED'}]
for(const properties of revokeCases){
 test('replay stops on '+properties.code+' and preserves every unacknowledged operation',async()=>{
  const outbox=fixture([operation(first),operation(second)]),calls=[],error=Object.assign(Error(properties.code),properties)
  await assert.rejects(recoverCoachDraftOutbox({ownerId,outbox,send:async(revision,value)=>{calls.push(value.protocol.id);throw error}}),e=>e===error)
  assert.deepEqual(calls,[first]);assert.equal(outbox.rows.length,2)
 })
 test('discard recovery stops all replay on '+properties.code+' without retiring cancellation',async()=>{
  const outbox=fixture([operation(first),operation(second)]),discardOutbox=fixture([first,second].map(id=>({identity:id,revision:0,value:{id}}))),calls=[]
  const error=Object.assign(Error(properties.code),properties)
  await assert.rejects(recoverCoachDraftOutbox({ownerId,outbox,discardOutbox,send:()=>assert.fail('no transcript replay after access refusal'),sendDiscard:async id=>{calls.push(id);throw error}}),e=>e===error)
  assert.deepEqual(calls,[first]);assert.equal(outbox.rows.length,2);assert.equal(discardOutbox.rows.length,2)
 })
}
test('a record conflict still allows an unrelated authorized operation to replay',async()=>{
 const outbox=fixture([operation(first),operation(second)]),calls=[]
 const result=await recoverCoachDraftOutbox({ownerId,outbox,send:async(revision,value)=>{
  calls.push(value.protocol.id);if(value.protocol.id===first)throw Object.assign(Error('Conflict'),{status:409,code:'MY_COACH_DRAFT_CONFLICT'})
  return {saved:true,id:value.protocol.id,revision}
 }})
 assert.deepEqual(calls,[first,second]);assert.equal(result.recovered,1);assert.equal(result.blocked.length,1);assert.equal(outbox.rows.length,1)
})

test('recovery cancelled in the dispatch microtask does not invoke the old-account transcript sender',async()=>{
 const outbox=fixture([operation(first),operation(second)]),controller=new AbortController(),calls=[]
 const pending=recoverCoachDraftOutbox({ownerId,outbox,signal:controller.signal,send:async(revision,value)=>{calls.push(value.protocol.id);return {saved:true,id:value.protocol.id,revision}}})
 queueMicrotask(()=>controller.abort())
 await assert.rejects(pending,/DRAFT_OUTBOX_CANCELLED/)
 await Promise.resolve()
 assert.deepEqual(calls,[]);assert.equal(outbox.rows.length,2)
})
test('discard recovery cancelled before dispatch preserves intent and never invokes either sender',async()=>{
 const outbox=fixture([operation(first),operation(second)]),discardOutbox=fixture([{identity:first,revision:0,value:{id:first}}]),controller=new AbortController(),calls=[]
 const pending=recoverCoachDraftOutbox({ownerId,outbox,discardOutbox,signal:controller.signal,send:()=>{calls.push('save')},sendDiscard:async id=>{calls.push('discard');return {deleted:true,id}}})
 queueMicrotask(()=>queueMicrotask(()=>controller.abort()))
 await assert.rejects(pending,/DRAFT_OUTBOX_CANCELLED/)
 await Promise.resolve()
 assert.deepEqual(calls,[]);assert.equal(outbox.rows.length,2);assert.equal(discardOutbox.rows.length,1)
})
