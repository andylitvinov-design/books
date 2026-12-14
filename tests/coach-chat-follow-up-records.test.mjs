import test from 'node:test'
import assert from 'node:assert/strict'
import {buildChatFollowUpRecord,projectCommittedChatFollowUps} from '../lib/app/coach-chat-follow-up-records.mjs'
import {projectCoachChatInbox} from '../lib/app/coach-chat-inbox.mjs'
import {planChatFollowUp,CHAT_FOLLOW_UP_DELAY_MS} from '../lib/coaching/scenario-modules/chat-follow-up.mjs'
const sessionId='235973a7-9389-4c8a-a97b-45d2e54b7082',at=Date.parse('2026-12-10T12:00:00Z'),sentAt=at+CHAT_FOLLOW_UP_DELAY_MS
const allowedIds=['mira','caesar'],activity={key:'a'.repeat(64),coachId:'mira',locale:'ru',at}
const plan=planChatFollowUp({activity,allowedIds,now:sentAt,consent:{enabled:true,enabledAt:at-1},deliveredKeys:[],activeSession:false,safetyHold:false,hasOpenUnansweredFollowUp:false})
const record=buildChatFollowUpRecord(plan,{sourceSessionId:sessionId,sentAt,allowedIds})
const committed={...record,state:'committed'}
const group={coachId:'mira',sessions:[{id:sessionId,state:'saved',at:new Date(at).toISOString()}]}
test('delivery candidate is immutable and has its own stable message key',()=>{
 assert.ok(record)
 assert.match(record.key,/^[a-f0-9]{64}$/)
 assert.notEqual(record.key,activity.key)
 assert.equal(buildChatFollowUpRecord(plan,{sourceSessionId:sessionId,sentAt:sentAt+1,allowedIds}).key,record.key)
 assert.equal(buildChatFollowUpRecord(plan,{sourceSessionId:sessionId,sentAt:sentAt-1,allowedIds}),null)
 assert.equal(buildChatFollowUpRecord({...plan,text:'forged'},{sourceSessionId:sessionId,sentAt,allowedIds}),null)
 assert.equal(buildChatFollowUpRecord(plan,{sourceSessionId:'unknown',sentAt,allowedIds}),null)
})
test('only committed, exact, owner-scoped retained source is projected, once',()=>{
 const rows=projectCommittedChatFollowUps([committed,committed],group,sentAt)
 assert.equal(rows.length,1)
 assert.equal(rows[0].role,'assistant')
 assert.equal(rows[0].key,record.key)
 assert.equal(rows[0].kind,'chat-follow-up')
 for(const name of ['sourceKey','sourceSessionId','sessionId','dueAt'])assert.ok(!Object.hasOwn(rows[0],name))
 assert.deepEqual(projectCommittedChatFollowUps([record],group,sentAt),[])
 assert.deepEqual(projectCommittedChatFollowUps([committed],{...group,coachId:'caesar'},sentAt),[])
 assert.deepEqual(projectCommittedChatFollowUps([committed],{...group,sessions:[]},sentAt),[])
 assert.deepEqual(projectCommittedChatFollowUps([committed],group,sentAt-1),[])
 assert.deepEqual(projectCommittedChatFollowUps([committed,{...committed,sentAt:sentAt+1}],group,sentAt+1),[])
 for(const patch of [{text:'wrong'},{key:'b'.repeat(64)},{locale:'es'},{release:'wrong'},{scenarioId:'other'},{sourceSessionId:'unknown'}])
  assert.deepEqual(projectCommittedChatFollowUps([{...committed,...patch}],group,sentAt),[])
})
test('check-in enters canonical directory and thread, uses normal unread receipt and never creates a session',()=>{
 const saved=[{id:sessionId,personaId:'mira',provenance:'client_reviewed_dialogue',turns:[{role:'assistant',content:'Previous reply',capturedAt:new Date(at).toISOString()}]}]
 const [directory]=projectCoachChatInbox([group],saved,[],{},null,null,[committed])
 assert.equal(directory.latest.key,record.key)
 assert.equal(directory.latest.kind,'chat-follow-up')
 assert.equal(directory.readStatus,'unread')
 assert.equal(directory.messages,undefined)
 assert.deepEqual(directory.sessions,group.sessions)
 const [thread]=projectCoachChatInbox([group],saved,[],{},'mira',null,[committed])
 assert.deepEqual(thread.messages.map(m=>m.text),['Previous reply',record.text])
 assert.equal(thread.latestIncomingKey,record.key)
 assert.equal(projectCoachChatInbox([group],saved,[],{mira:[record.key]},'mira',null,[committed])[0].readStatus,'read')
 assert.equal(projectCoachChatInbox([group],saved,[],{},'mira')[0].messages.length,1)
})
