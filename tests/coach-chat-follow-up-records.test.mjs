import test from 'node:test'
import assert from 'node:assert/strict'
import {buildChatFollowUpRecord,projectCommittedChatFollowUps,resolveCoachChatFollowUpReply,commitDueChatFollowUp} from '../lib/app/coach-chat-follow-up-records.mjs'
import {projectCoachChatInbox} from '../lib/app/coach-chat-inbox.mjs'
import {planChatFollowUp,CHAT_FOLLOW_UP_DELAY_MS} from '../lib/coaching/scenario-modules/chat-follow-up.mjs'
const sessionId='235973a7-9389-4c8a-a97b-45d2e54b7082',at=Date.parse('2026-12-10T12:00:00Z'),sentAt=at+CHAT_FOLLOW_UP_DELAY_MS
const allowedIds=['mira','caesar'],activity={key:'a'.repeat(64),coachId:'mira',locale:'ru',at}
const plan=planChatFollowUp({activity,allowedIds,now:sentAt,consent:{enabled:true,enabledAt:at-1},deliveredKeys:[],activeSession:false,safetyHold:false,hasOpenUnansweredFollowUp:false})
const record=buildChatFollowUpRecord(plan,{sourceSessionId:sessionId,sentAt,allowedIds})
const projectionOwner='3c3764b7-d89c-4eba-8f31-b7ff62315386',projectionOther='70f15ac8-c887-4de2-a743-dd2536bef7aa'
const committed={...record,state:'committed',accountId:projectionOwner}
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
 const rows=projectCommittedChatFollowUps([committed,committed],group,sentAt,projectionOwner)
 assert.equal(rows.length,1)
 assert.equal(rows[0].role,'assistant')
 assert.equal(rows[0].key,record.key)
 assert.equal(rows[0].kind,'chat-follow-up')
 for(const name of ['sourceKey','sourceSessionId','sessionId','dueAt'])assert.ok(!Object.hasOwn(rows[0],name))
 assert.deepEqual(projectCommittedChatFollowUps([record],group,sentAt,projectionOwner),[])
 assert.deepEqual(projectCommittedChatFollowUps([committed],{...group,coachId:'caesar'},sentAt,projectionOwner),[])
 assert.deepEqual(projectCommittedChatFollowUps([committed],{...group,sessions:[]},sentAt,projectionOwner),[])
 assert.deepEqual(projectCommittedChatFollowUps([committed],group,sentAt-1,projectionOwner),[])
 assert.deepEqual(projectCommittedChatFollowUps([committed,{...committed,sentAt:sentAt+1}],group,sentAt+1,projectionOwner),[])
 for(const patch of [{text:'wrong'},{key:'b'.repeat(64)},{locale:'es'},{release:'wrong'},{scenarioId:'other'},{sourceSessionId:'unknown'}])
  assert.deepEqual(projectCommittedChatFollowUps([{...committed,...patch}],group,sentAt,projectionOwner),[])
})
test('check-in enters canonical directory and thread, uses normal unread receipt and never creates a session',()=>{
 const saved=[{id:sessionId,personaId:'mira',provenance:'client_reviewed_dialogue',turns:[{role:'assistant',content:'Previous reply',capturedAt:new Date(at).toISOString()}]}]
 const [directory]=projectCoachChatInbox([group],saved,[],{},null,null,[committed],projectionOwner)
 assert.equal(directory.latest.key,record.key)
 assert.equal(directory.latest.kind,'chat-follow-up')
 assert.equal(directory.readStatus,'unread')
 assert.equal(directory.messages,undefined)
 assert.deepEqual(directory.sessions,group.sessions)
 const [thread]=projectCoachChatInbox([group],saved,[],{},'mira',null,[committed],projectionOwner)
 assert.deepEqual(thread.messages.map(m=>m.text),['Previous reply',record.text])
 assert.equal(thread.latestIncomingKey,record.key)
 assert.equal(projectCoachChatInbox([group],saved,[],{mira:[record.key]},'mira',null,[committed],projectionOwner)[0].readStatus,'read')
 assert.equal(projectCoachChatInbox([group],saved,[],{},'mira')[0].messages.length,1)
})

test('committed records from another account or without a verified owner stay invisible',()=>{
 const other={...committed,accountId:projectionOther}
 assert.deepEqual(projectCommittedChatFollowUps([committed],group,sentAt),[])
 assert.deepEqual(projectCommittedChatFollowUps([other],group,sentAt,projectionOwner),[])
 assert.equal(projectCommittedChatFollowUps([other,committed],group,sentAt,projectionOwner).length,1)
 assert.deepEqual(projectCoachChatInbox([group],[],[],{},'mira',null,[committed])[0].messages,[])
})

test('a reply resolves the Chat scenario only from the verified owner, retained source and original active grant',()=>{
 const accountId='3c3764b7-d89c-4eba-8f31-b7ff62315386',other='70f15ac8-c887-4de2-a743-dd2536bef7aa'
 const sourceSession={accountId,id:sessionId,coachId:'mira',retained:true}
 const grant={accountId,enabled:true,generation:3,enabledAt:at-1}
 const delivery={...committed,accountId,grantGeneration:3}
 const input={accountId,coachId:'mira',requestedMessageKey:record.key,now:sentAt+1,allowedIds,
  delivery,grant,sourceSession,safetyHold:false}
 const reply=resolveCoachChatFollowUpReply(input)
 assert.equal(reply?.scenarioId,'chat')
 assert.equal(reply?.locale,'ru')
 const maxAge=30*24*60*60*1000
 assert.equal(resolveCoachChatFollowUpReply({...input,now:sentAt+maxAge})?.scenarioId,'chat')
 assert.equal(resolveCoachChatFollowUpReply({...input,now:sentAt+maxAge+1}),null)
 assert.deepEqual(projectCommittedChatFollowUps([delivery],{coachId:'mira',sessions:[{id:sessionId}]},sentAt+maxAge+1,accountId),[])
 assert.match(reply.instructions,/not Smart Start|not a new acquaintance/)
 assert.match(reply.instructions,/Do not repeat it/)
 assert.deepEqual(Object.keys(reply).sort(),['coachId','instructions','locale','release','scenarioId'].sort())
 for(const patch of [
  {coachId:'caesar'},{requestedMessageKey:'b'.repeat(64)},{now:sentAt-1},
  {accountId:other},{allowedIds:['caesar']},{safetyHold:undefined},{safetyHold:true},
  {sourceSession:{...sourceSession,accountId:other}},{sourceSession:{...sourceSession,retained:false}},
  {sourceSession:{...sourceSession,coachId:'caesar'}},{grant:{...grant,enabled:false}},
  {grant:{...grant,generation:4}},{grant:{...grant,enabledAt:at+1}},
  {delivery:{...delivery,state:'pending'}},{delivery:{...delivery,text:'forged'}},
  {delivery:{...delivery,accountId:other}},{delivery:null},
 ])assert.equal(resolveCoachChatFollowUpReply({...input,...patch}),null)
})

const workerAccount='3c3764b7-d89c-4eba-8f31-b7ff62315386'
const workerOther='70f15ac8-c887-4de2-a743-dd2536bef7aa'
const workerSnapshot={accountId:workerAccount,accountActive:true,now:sentAt,coverageComplete:true,
 events:[{...activity,source:'verified-client-exchange',privateContent:'not for persistence'}],
 grant:{accountId:workerAccount,generation:7,enabled:true,enabledAt:at-1},
 sourceSession:{accountId:workerAccount,id:sessionId,coachId:'mira',exchangeKey:activity.key,retained:true},
 deliveredKeys:[],hasOpenUnansweredFollowUp:false,activeSession:false,safetyHold:false}
const dispatch=(repository,more={})=>commitDueChatFollowUp({
 repository,accountId:workerAccount,claimedSourceKey:activity.key,allowedIds,...more
})
test('worker builds a minimal committed row from a freshly locked verified snapshot',async()=>{
 const calls=[]
 const status=await dispatch({withAccountLock:async(account,run)=>{
  assert.equal(account,workerAccount)
  calls.push('lock')
  const result=await run({readState:async()=>{calls.push('read');return workerSnapshot},
   insertIfAbsent:async(row)=>{calls.push('insert')
    assert.deepEqual(row,{...committed,accountId:workerAccount,grantGeneration:7})
    return 'inserted'
   }})
  calls.push('commit')
  return result
 }})
 assert.equal(status,'committed')
 assert.deepEqual(calls,['lock','read','insert','commit'])
})
test('worker suppresses stale claims, revoked grants, ambiguity, deleted source and unsafe account',async()=>{
 for(const patch of [
  {accountId:workerOther},{accountActive:false},{accountActive:undefined},{coverageComplete:false},{now:sentAt-1},
  {events:[...workerSnapshot.events,{...workerSnapshot.events[0],key:'b'.repeat(64),at:at+1,coachId:'caesar'}]},
  {events:[...workerSnapshot.events,{...workerSnapshot.events[0],key:'b'.repeat(64)}]},
  {grant:{...workerSnapshot.grant,accountId:workerOther}},{grant:{...workerSnapshot.grant,enabled:false}},
  {grant:{...workerSnapshot.grant,enabledAt:at+1}},{grant:{...workerSnapshot.grant,generation:null}},
  {sourceSession:{...workerSnapshot.sourceSession,retained:false}},
  {sourceSession:{...workerSnapshot.sourceSession,exchangeKey:'b'.repeat(64)}},
  {sourceSession:{...workerSnapshot.sourceSession,accountId:workerOther}},
  {deliveredKeys:[activity.key]},{safetyHold:true},{safetyHold:undefined},
  {hasOpenUnansweredFollowUp:true},{activeSession:true},
 ])assert.equal(await dispatch({withAccountLock:async(_,run)=>run({
  readState:async()=>({...workerSnapshot,...patch}),insertIfAbsent:async()=>assert.fail('unexpected insert')
 })}),'skipped')
 assert.equal(await dispatch({withAccountLock:async()=>assert.fail('invalid claim locked')},{claimedSourceKey:'invalid'}),'skipped')
})
test('transaction adapter handles retry, duplicate and storage failure without claiming a send',async()=>{
 let next=Promise.resolve(),committedRows=0
 const repository={withAccountLock:(account,run)=>{
  assert.equal(account,workerAccount)
  const attempt=next.then(()=>run({readState:async()=>workerSnapshot,
   insertIfAbsent:async()=>committedRows?'duplicate':(committedRows++,'inserted')}))
  next=attempt.catch(()=>{})
  return attempt
 }}
 assert.deepEqual(await Promise.all([dispatch(repository),dispatch(repository)]),['committed','skipped'])
 assert.equal(await dispatch(repository),'skipped')
 assert.equal(committedRows,1)
 await assert.rejects(dispatch({withAccountLock:async(_,run)=>run({
  readState:async()=>workerSnapshot,insertIfAbsent:async()=>undefined
 })}),/FOLLOW_UP_COMMIT_UNVERIFIED/)
 await assert.rejects(dispatch({withAccountLock:async(_,run)=>{
  await run({readState:async()=>workerSnapshot,insertIfAbsent:async()=> 'inserted'})
  throw Error('synthetic rollback')
 }}),/synthetic rollback/)
})
