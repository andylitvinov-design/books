import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createProfileDraftAction,sendProfileDraftAction,recoverProfileDraftActions,rebaseProfileDraftAction,
  profileDraftActionAcknowledged,profileDraftArchivedAcknowledged,discardProfileDraftActions} from '../lib/personal-coaching/profile-draft-outbox.mjs'
import {coachProfileDraftTransitionV3,coachProfileDraftViewV3} from '../lib/coaching/coach-profile-draft-v3.mjs'
import {coachOpeningProgress,coachOpeningProtocolSnapshot} from '../lib/coaching/coach-opening-protocol.mjs'
import {buildCoachProfileArchiveV3} from '../lib/coaching/coach-profile-archive-v3.mjs'

const owner='synthetic-owner',id='11111111-1111-4111-8111-111111111111',requestId='22222222-2222-4222-8222-222222222222',nextId='33333333-3333-4333-8333-333333333333'
const protocol={id,personaId:'mira',methodId:'grow',locale:'en',courseSessionId:'introductory',startedAt:'2026-12-09T00:00:00.000Z',
 turns:[{role:'assistant',content:'Synthetic pending question',mode:'offline'}]}
const step={track:'outer',closed:false,canPrioritize:true,pending:{id:'question-1',turnId:'turn-1',text:'Synthetic pending question',axis:'health',slot:'current'}}
const request={action:'profile-answer',id,revision:4,consent:true,questionId:'question-1',questionTurnId:'turn-1',content:'Synthetic answer 6',requestId}
const action=()=>createProfileDraftAction({request,protocol,step,activeCoachId:'mira'})
const receipt=(value,revision=value.request.revision+1)=>({requestId:value.request.requestId,draft:{id:value.request.id,revision,
 courseSessionId:value.scope.courseSessionId,protocol:{...protocol,id:value.request.id,personaId:value.scope.personaId,locale:value.scope.locale},profileStep:step}})
function outboxFixture(){
 const rows=new Map();let serial=0
 return {rows,
  async stage(account,identity,revision,value){
   const key=JSON.stringify([account,identity,revision]),old=rows.get(key)
   if(old){if(JSON.stringify(old.value)!==JSON.stringify(value))throw Object.assign(Error('conflict'),{code:'COACH_OUTBOX_CONFLICT'});return old}
   const operation={recordKey:key,identity,revision,operationId:String(++serial),value:structuredClone(value)};rows.set(key,operation);return operation
  },async list(account){return [...rows.values()].filter(row=>JSON.parse(row.recordKey)[0]===account)},
  async remove(account,op){assert.equal(JSON.parse(op.recordKey)[0],account);rows.delete(op.recordKey)},
 }
}
test('an exact submitted private answer is staged before the first failed request and recovered for its own account',async()=>{
 const outbox=outboxFixture(),value=await action()
 await assert.rejects(sendProfileDraftAction({ownerId:owner,value,outbox,send:async body=>{
  assert.equal(outbox.rows.size,1);assert.deepEqual(body,request);throw Error('offline')
 }}),/offline/u)
 assert.equal(outbox.rows.size,1)
 assert.deepEqual(await recoverProfileDraftActions({ownerId:'other',outbox,send:()=>assert.fail('other owner')}),{recovered:0,pending:[]})
 const result=await recoverProfileDraftActions({ownerId:owner,outbox,send:async body=>{
  assert.deepEqual(body,request);return receipt(value)
 }})
 assert.deepEqual(result,{recovered:1,pending:[]});assert.equal(outbox.rows.size,0)
})
test('lost ACK and later revisions retry the original request receipt without adding a second answer',async()=>{
 const outbox=outboxFixture(),value=await action();let applied=0,existing=null,dropResponse=true
 const send=async body=>{
  if(!existing){applied++;existing=structuredClone(body)}
  assert.deepEqual(body,existing)
  if(dropResponse){dropResponse=false;throw Error('lost ACK')}
  return receipt(value,9)
 }
 await assert.rejects(sendProfileDraftAction({ownerId:owner,value,outbox,send}),/lost ACK/u)
 const result=await recoverProfileDraftActions({ownerId:owner,outbox,send})
 assert.equal(applied,1);assert.deepEqual(result,{recovered:1,pending:[]})
})
test('wrong request, account scope, or acknowledgment cannot retire a pending answer',async()=>{
 const outbox=outboxFixture(),value=await action()
 for(const alter of [r=>({...r,requestId:nextId}),r=>({...r,draft:{...r.draft,id:nextId}}),r=>({...r,draft:{...r.draft,revision:4}}),
  r=>({...r,draft:{...r.draft,protocol:{...r.draft.protocol,personaId:'max'}}})]){
  const result=alter(receipt(value));assert.equal(profileDraftActionAcknowledged(value,result),false)
  await assert.rejects(sendProfileDraftAction({ownerId:owner,value,outbox,send:async()=>result}),/NOT_ACKNOWLEDGED/u)
  assert.equal(outbox.rows.size,1)
 }
})
test('only an unchanged question and traversal can rebind an unsent answer after explicit Continue',async()=>{
 const value=await action(),scope={protocol,step,revision:5,activeCoachId:'mira',traversalStart:0,newRequestId:()=>nextId}
 const rebased=await rebaseProfileDraftAction(value,scope)
 assert.equal(rebased.request.revision,5);assert.equal(rebased.request.requestId,nextId)
 assert.deepEqual(rebased.supersedes,[requestId]);assert.equal(rebased.request.content,request.content)
 for(const wrong of [{step:{...step,pending:{...step.pending,id:'next-question'}}},{traversalStart:1},{activeCoachId:'max'},
  {protocol:{...protocol,dialogueRelease:'different-edition'}},{protocol:{...protocol,startedAt:'2026-12-08T00:00:00.000Z'}},
  {protocol:{...protocol,turns:[...protocol.turns,{role:'user',content:'Another answer'}]}}]){
  assert.equal(await rebaseProfileDraftAction(value,{...scope,...wrong}),null)
 }
 const outbox=outboxFixture();await outbox.stage(owner,id,4,value)
 await assert.rejects(sendProfileDraftAction({ownerId:owner,value:rebased,outbox,send:async()=>{throw Error('offline')}}),/offline/u)
 assert.equal(outbox.rows.size,2)
 const result=await recoverProfileDraftActions({ownerId:owner,outbox,send:async body=>{
  assert.equal(body.requestId,nextId,'newest exact receipt supersedes the same earlier answer');return receipt(rebased)
 }})
 assert.deepEqual(result,{recovered:1,pending:[]});assert.equal(outbox.rows.size,0)
})
test('caller mutation cannot change an encrypted action or its exact retry',async()=>{
 const input=structuredClone({request,protocol,step,activeCoachId:'mira'}),building=createProfileDraftAction(input)
 input.request.content='mutated';input.protocol.turns[0].content='mutated question'
 const value=await building;assert.equal(value.request.content,request.content)
 const outbox=outboxFixture(),sending=sendProfileDraftAction({ownerId:owner,value,outbox,send:async body=>{
  assert.equal(body.content,request.content);return receipt({...value,request:{...value.request,content:request.content}})
 }})
 value.request.content='changed later'
 await sending;assert.equal(outbox.rows.size,0)
})
test('pending actions survive unknown conflicts and disappear only on a verified tombstone',async()=>{
 const outbox=outboxFixture(),value=await action();await outbox.stage(owner,id,4,value)
 const conflicted=await recoverProfileDraftActions({ownerId:owner,outbox,send:async()=>{throw Object.assign(Error('conflict'),{status:409,code:'MY_COACH_DRAFT_CONFLICT'})}})
 assert.equal(conflicted.pending.length,1)
 const deleted=await recoverProfileDraftActions({ownerId:owner,outbox,send:async()=>{throw Object.assign(Error('deleted'),{status:410,code:'MY_COACH_DRAFT_DISCARDED'})}})
 assert.deepEqual(deleted,{recovered:0,pending:[]})
 await outbox.stage(owner,id,4,value);await discardProfileDraftActions(owner,id,outbox);assert.equal(outbox.rows.size,0)
})
test('finalized archive retires a stale typed answer only through its exact signed source binding',async()=>{
 const openingTurns=['Yes','Alice','Personal profile','I feel calm','Yes']
 const opening=coachOpeningProtocolSnapshot(coachOpeningProgress({turns:openingTurns,locale:'en',personaId:'mira'}))
 const base={revision:1,courseSessionId:'introductory',protocol:{...protocol,opening,completedAt:protocol.startedAt,
  turns:openingTurns.flatMap(content=>[{role:'user',content},{role:'assistant',content:'Opening response'}])}}
 const start=coachProfileDraftTransitionV3(base,{action:'profile-start',id,revision:1,consent:true},protocol.startedAt)
 const active={...base,...start,revision:2},pending=coachProfileDraftViewV3(active)
 const input={action:'profile-answer',id,revision:2,consent:true,questionId:pending.pending.id,questionTurnId:pending.pending.turnId,content:'6',requestId}
 const value=await createProfileDraftAction({request:input,protocol:active.protocol,step:pending,activeCoachId:'mira'})
 const answered=coachProfileDraftTransitionV3(active,input,protocol.startedAt)
 const block=buildCoachProfileArchiveV3(answered.serverLedger)
 const saved={...answered.protocol,lifeBalanceCheckin:{block,receipt:'f'.repeat(64)}}
 assert.equal(await profileDraftArchivedAcknowledged(value,{kind:'saved',protocol:saved}),true)
 assert.equal(await profileDraftArchivedAcknowledged({...value,request:{...value.request,content:'7'}},{kind:'saved',protocol:saved}),false)
 assert.equal(await profileDraftArchivedAcknowledged({...value,request:{...value.request,questionTurnId:'another'}},{kind:'saved',protocol:saved}),false)
 const changed=structuredClone(saved);changed.turns[0].content='Other opening'
 assert.equal(await profileDraftArchivedAcknowledged(value,{kind:'saved',protocol:changed}),false)
 const outbox=outboxFixture();await outbox.stage(owner,id,2,value)
 const recovered=await recoverProfileDraftActions({ownerId:owner,outbox,
  send:async()=>{throw Object.assign(Error('finalized'),{status:409,code:'MY_COACH_DRAFT_CONFLICT'})},
  readPage:async key=>{assert.equal(key,id);return {kind:'saved',protocol:saved}}})
 assert.deepEqual(recovered,{recovered:1,pending:[]})
})
test('ordinary UI stages before authorization, restores pending text, and offers exact retry without provider calls',()=>{
 const source=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const send=source.slice(source.indexOf('async function sendPendingPrivateProfile'),source.indexOf('async function retryPrivateProfileAction'))
 assert.match(send,/sendProfileDraftAction/u);assert.match(send,/headers:await structuredRecoveryHeaders\(\)/u)
 const replay=source.slice(source.indexOf('async function recoverPendingPrivateDrafts'),source.indexOf('function queuePrivateDraft'))
 assert.match(replay,/recoverProfileDraftActions/u);assert.match(replay,/sendPrivateProfileRequest\(owner,request,options\)/u)
 assert.doesNotMatch(replay,/structuredRecoveryHeaders|confirm-recovery|provider|Gemini/u)
 assert.match(source,/profileV3Pending\.request\.content/u);assert.match(source,/retryPrivateProfileAction\(true\)/u)
})
