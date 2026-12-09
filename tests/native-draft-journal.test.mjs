import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {createNativeDraftRecorder,recoverNativeDraftOutbox,readNativeDraftHistory,recheckNativeDraftHistory,nativeDraftPresentation,nativeDraftSender} from '../lib/coaching/native-draft-journal.mjs'
import {nativeRuntimeScenarioSpec} from '../lib/coaching/native-rehearsal-protocol.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import {journalWrite} from '../lib/app/daybook-journal-contract.mjs'
import {normalizeNativeDraft,renderNativeDraft} from '../lib/coaching/native-draft-contract.mjs'

const sessionId='00000000-0000-4000-8000-000000000001',accountId='owner-a',at=Date.parse('2026-12-09T14:00:00Z')
const spec={program:'clarity',courseSessionId:'clarity_day_1',locale:'en',version:'draft-test-v1',resumeCoachId:'mira',stages:[{id:'situation'}],fields:[{id:'goal',label:'Goal',question:'What general outcome could be useful?',kind:'text',stage:'situation'}]}
function memoryOutbox(){
 const ops=new Map()
 return {ops,async stage(owner,identity,revision,value){const recordKey=JSON.stringify([owner,identity,revision]);const old=ops.get(recordKey);if(old){assert.deepEqual(old.value,value);return old}const op={recordKey,identity,revision,operationId:randomUUID(),value:structuredClone(value)};ops.set(recordKey,op);return op},async list(owner){return [...ops.values()].filter(op=>JSON.parse(op.recordKey)[0]===owner)},async remove(owner,op){assert.equal(JSON.parse(op.recordKey)[0],owner);ops.delete(op.recordKey)}}
}
function server(){
 const entries=new Map(),receipts=new Map();let block=false,never=false
 const error=(code,status)=>Object.assign(Error(code),{code,status})
 const fetcher=async(path,body,method,options)=>{
  assert.equal(options.accountId,accountId)
  if(block)throw error('SERVICE_UNAVAILABLE',503)
  if(never)return new Promise(()=>{})
  if(method==='GET')return path.includes('?id=')?{entry:entries.get(decodeURIComponent(path.split('?id=')[1]))}:{entries:[...entries.values()].reverse(),nextCursor:null}
  const value=journalWrite(body),old=entries.get(body.id),receipt=receipts.get(body.operationId)
  if(receipt){if(!old)throw error('JOURNAL_ENTRY_DELETED',410);if(old.revision!==receipt.revision)throw error('JOURNAL_REVISION_ADVANCED',409);return {saved:true,entry:old}}
  if((old?.revision??0)!==body.revision)throw error('JOURNAL_REVISION_CONFLICT',409)
  delete value.operationId
  const entry={...value,revision:body.revision+1};entries.set(entry.id,entry);receipts.set(body.operationId,entry)
  return {saved:true,entry}
 }
 return {fetcher,entries,receipts,setBlocked:value=>{block=value},setNever:value=>{never=value}}
}
function recorder(extra={}){const remote=server(),outbox=memoryOutbox(),statuses=[];const writer=createNativeDraftRecorder({fetcher:remote.fetcher,accountId,sessionId,spec,timezone:'UTC',localDay:'2026-12-09',outbox,newId:randomUUID,notify:s=>statuses.push(s),queueOptions:{timeoutMs:30,schedule:()=>0,unschedule:()=>{}},...extra});return {remote,outbox,writer,statuses}}
const coach=(text,n=0)=>[{role:'coach',text,atMs:at+n}]
const client=(text,n=1)=>[{role:'client',text,atMs:at+n}]

test('raw final words persist before field review, including unmatched and longer answers',async()=>{
 const {remote,writer}=recorder()
 assert.equal(writer.append(client('I need a different kind of conversation. '.repeat(12))),true)
 assert.equal(writer.state().recheck.rows.length,0)
 assert.equal(await writer.flush(),true)
 const [entry]=remote.entries.values()
 assert.equal(entry.nativeDraft.events[0].client,'I need a different kind of conversation. '.repeat(12))
 assert.match(entry.text,/Draft protocol/)
 assert.equal(writer.state().reviewed,false)
 assert.equal(entry.tags.includes('native-practice'),false)
 writer.close()
})

test('final input is durably staged before completion; later finalization is rechecked once',async()=>{
 const {remote,writer}=recorder()
 writer.append(coach(spec.fields[0].question))
 writer.append(client('A manageable outcome'),{inputFinal:true})
 await writer.settleLocal()
 assert.equal(writer.recheck().rows[0]?.value,'A manageable outcome')
 assert.equal(await writer.flush(),true)
 assert.equal([...remote.entries.values()][0].nativeDraft.events.at(-1).inputFinal,true)
 writer.append([...client('A manageable outcome',2),...coach('Thank you.',2)])
 await writer.flush()
 assert.equal(writer.recheck().rows.length,1)
 assert.equal(writer.state().recheck.rows[0].value,'A manageable outcome')
 writer.close()
})

test('parser failure cannot cancel raw storage and later recheck recovers candidates',async()=>{
 const mutable=structuredClone(spec),{remote,writer}=recorder({spec:mutable})
 writer.append(coach(spec.fields[0].question))
 const fields=mutable.fields;mutable.fields=[]
 assert.equal(writer.append(client('A clear next step')),true)
 assert.equal(await writer.flush(),true)
 assert.equal([...remote.entries.values()][0].nativeDraft.events.at(-1).client,'A clear next step')
 mutable.fields=fields
 assert.equal(writer.recheck().rows[0]?.value,'A clear next step')
 writer.close()
})

test('a stalled send does not strand later local revisions; reload replays exact ordered operations',async()=>{
 const {remote,outbox,writer}=recorder()
 remote.setNever(true)
 writer.append(coach(spec.fields[0].question));writer.append(client('A retained reply'))
 await writer.settleLocal()
 assert.equal(outbox.ops.size,2)
 assert.equal(await writer.flush(),false)
 writer.close();remote.setNever(false)
 const result=await recoverNativeDraftOutbox({fetcher:remote.fetcher,accountId,outbox})
 assert.deepEqual(result,{recovered:2,blocked:[]})
 assert.equal(outbox.ops.size,0)
 const history=await readNativeDraftHistory({fetcher:remote.fetcher,accountId,sessionId,spec})
 assert.equal(history[0].revision,2)
 assert.equal(recheckNativeDraftHistory(sessionId,spec,history).rows[0]?.value,'A retained reply')
})

test('long sessions rotate chunks before validation overflow without clipping or losing the next event',async()=>{
 const {remote,writer}=recorder()
 const a='x'.repeat(7800),b='y'.repeat(7800),c='z'.repeat(7800)
 assert.equal(writer.append(client(a)),true);assert.equal(writer.append(client(b,2)),true);assert.equal(writer.append(client(c,3)),true)
 assert.equal(await writer.flush(),true)
 const history=await readNativeDraftHistory({fetcher:remote.fetcher,accountId,sessionId,spec})
 assert.ok(history.length>=2)
 assert.deepEqual(history.flatMap(entry=>entry.nativeDraft.events.map(event=>event.client)),[a,b,c])
 writer.close()
})

test('interrupted coach output does not discard the final client answer or make an unplayed question evidence',async()=>{
 const {remote,writer}=recorder()
 writer.append(coach(spec.fields[0].question))
 writer.append([...client('A real answer'),...coach('An unfinished new question',1)],{coachInterrupted:true})
 await writer.flush()
 const history=await readNativeDraftHistory({fetcher:remote.fetcher,accountId,sessionId,spec})
 assert.equal(recheckNativeDraftHistory(sessionId,spec,history).rows[0]?.value,'A real answer')
 writer.close()
})

test('a rejected final caption remains in the raw draft but cannot become a field on recheck',async()=>{
 const {remote,writer}=recorder()
 writer.append(coach(spec.fields[0].question))
 writer.append(client('Unreliable recognition',2),{inputFinal:true})
 assert.equal(writer.recheck().rows.length,1)
 writer.append([],{inputRejected:true,atMs:at+3})
 writer.append(coach('Please repeat that answer.',4))
 assert.equal(await writer.flush(),true)
 const history=await readNativeDraftHistory({fetcher:remote.fetcher,accountId,sessionId,spec})
 assert.ok(history[0].text.includes('Unreliable recognition'))
 assert.ok(history[0].text.includes('unconfirmed'))
 const checked=recheckNativeDraftHistory(sessionId,spec,history)
 assert.equal(checked.rows.length,0);assert.equal(checked.rejected,1)
 writer.close()
})

test('field evidence retains the actual final-input time before a delayed coach completion',async()=>{
 const {writer}=recorder()
 writer.append(coach(spec.fields[0].question))
 writer.append(client('A considered outcome',2),{inputFinal:true})
 writer.append(coach('Thank you.',9000))
 assert.deepEqual(writer.recheck().fieldEvidence.goal,{atMs:at+2,sequence:2})
 await writer.flush();writer.close()
})

test('a conflict in another practice does not block or send that draft during selected recovery',async()=>{
 const {remote,outbox,writer}=recorder();remote.setBlocked(true)
 writer.append(client('Private Clarity draft'));await writer.settleLocal();await writer.flush();writer.close()
 let requests=0
 const selection={program:'anti-stress',courseSessionId:'anti_stress_mini',locale:'en',resumeCoachId:'mira'}
 const result=await recoverNativeDraftOutbox({fetcher:async()=>{requests++;throw Error('must not send unrelated scope')},accountId,outbox,selection})
 assert.deepEqual(result,{recovered:0,blocked:[]});assert.equal(requests,0);assert.equal(outbox.ops.size,1)
})

test('a revoked HTTP writer still stages subsequent words in a new protected chunk',async()=>{
 const outbox=memoryOutbox(),remote=server();let denied=true
 const fetcher=(...args)=>{if(denied)throw Object.assign(Error('AUTH_REQUIRED'),{code:'AUTH_REQUIRED',status:401});return remote.fetcher(...args)}
 const {writer}=recorder({fetcher,outbox})
 writer.append(client('First words'));await writer.settleLocal();assert.equal(await writer.flush(),false)
 assert.equal(writer.append(client('Still retained final words',2)),true)
 await writer.settleLocal();await writer.flush();writer.close()
 assert.equal(outbox.ops.size,2)
 denied=false
 assert.deepEqual(await recoverNativeDraftOutbox({fetcher,accountId,outbox,selection:spec}),{recovered:2,blocked:[]})
 const history=await readNativeDraftHistory({fetcher,accountId,sessionId,spec})
 assert.deepEqual(history.flatMap(entry=>entry.nativeDraft.events.map(event=>event.client)),['First words','Still retained final words'])
})

test('a capacity failure can never be transferred or presented as fully saved after auth expiry',async()=>{
 const {writer}=recorder({fetcher:async()=>{throw Object.assign(Error('AUTH_REQUIRED'),{status:401,code:'AUTH_REQUIRED'})}})
 for(let index=0;index<64;index++){
  assert.equal(writer.append(client('Retained words '+index,index)),true)
  await writer.settleLocal();await writer.flush()
 }
 assert.equal(writer.canTransfer(),true)
 assert.equal(writer.append(client('Capacity failure is visible',65)),false)
 assert.equal(writer.state().fullyRetained,false)
 assert.equal(writer.canTransfer(),false)
 assert.equal(await writer.flush(),false)
 assert.equal(writer.state().state,'error')
 writer.close()
})

test('account, attempt and exact edition are fenced; raw recovery never supplies approved or provider state',async()=>{
 const {remote,outbox,writer}=recorder();remote.setBlocked(true)
 writer.append(client('Local words'));await writer.settleLocal();await writer.flush();writer.close()
 assert.deepEqual(await recoverNativeDraftOutbox({fetcher:remote.fetcher,accountId:'other-owner',outbox}),{recovered:0,blocked:[]})
 assert.equal(outbox.ops.size,1);remote.setBlocked(false)
 await recoverNativeDraftOutbox({fetcher:remote.fetcher,accountId,outbox})
 await assert.rejects(()=>readNativeDraftHistory({fetcher:remote.fetcher,accountId,sessionId,spec:{...spec,version:'wrong-v2'}}),/SCOPE/)
 const history=await readNativeDraftHistory({fetcher:remote.fetcher,accountId,sessionId,spec})
 const review=recheckNativeDraftHistory(sessionId,spec,history)
 const snapshot=nativeDraftPresentation({id:sessionId,rows:[]},review)
 assert.equal(Object.hasOwn(snapshot,'resumeCursor'),false)
 assert.equal(Object.hasOwn(snapshot,'entryCheck'),false)
 assert.deepEqual(snapshot.rows,[])
})

test('lost ACK after later server revision retires only exact authenticated transcript prefix',async()=>{
 const {remote,outbox,writer}=recorder();remote.setBlocked(true)
 writer.append(client('First raw words'));writer.append(client('Second raw words',2))
 await writer.settleLocal();await writer.flush();writer.close();remote.setBlocked(false)
 const ops=[...outbox.ops.values()].sort((a,b)=>a.revision-b.revision),send=nativeDraftSender(remote.fetcher,accountId)
 for(const op of ops)await send(op.revision,op.value)
 assert.equal([...remote.entries.values()][0].revision,2)
 assert.deepEqual(await recoverNativeDraftOutbox({fetcher:remote.fetcher,accountId,outbox}),{recovered:2,blocked:[]})
})

test('deleted raw note is not resurrected, while another pending draft still recovers',async()=>{
 const {remote,outbox,writer}=recorder();remote.setBlocked(true)
 writer.append(client('Deleted draft'));await writer.settleLocal();await writer.flush();writer.close();remote.setBlocked(false)
 const [op]=outbox.ops.values();await nativeDraftSender(remote.fetcher,accountId)(op.revision,op.value)
 remote.entries.delete(op.value.protocol.id)
 const result=await recoverNativeDraftOutbox({fetcher:remote.fetcher,accountId,outbox})
 assert.equal(result.blocked.length,0);assert.equal(remote.entries.size,0);assert.equal(outbox.ops.size,0)
})

for(const locale of ['en','ru'])for(const personaId of PUBLIC_COACH_PERSONA_IDS){
 test('native raw draft scope and candidate recheck remain separate: '+personaId+' '+locale,async()=>{
  const actual=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId,compactExpress:true})
  const {remote,writer}=recorder({spec:actual})
  writer.append(client(locale==='ru'?'Можно сначала уточнить один вопрос?':'May I clarify a question first?'))
  assert.equal(await writer.flush(),true)
  const [entry]=remote.entries.values();assert.equal(entry.nativeDraft.coachId,personaId);assert.equal(entry.nativeDraft.locale,locale)
  assert.equal(writer.state().reviewed,false);assert.equal(entry.nativeDraft.events.length,1)
  writer.close()
 })
}

test('malformed, duplicated and wrong-scope raw chunks fail closed on recheck',()=>{
 const meta=normalizeNativeDraft({schema:'HH_NATIVE_DRAFT_V1',sessionId,program:spec.program,courseSessionId:spec.courseSessionId,coachId:'mira',locale:'en',version:spec.version,releaseId:null,chunkIndex:0,events:[{sequence:1,atMs:at,client:'Raw words'}]})
 const entry={id:randomUUID(),revision:1,kind:'note',goalId:null,locale:'en',timezone:'UTC',localDay:'2026-12-09',tags:['native-draft-v1',sessionId],nativeDraft:meta,text:renderNativeDraft(meta)}
 assert.throws(()=>recheckNativeDraftHistory(sessionId,spec,[entry,entry]),/SCOPE/)
 assert.throws(()=>recheckNativeDraftHistory(sessionId,spec,[{...entry,text:'changed'}]),/INVALID/)
})


test('draft field history preserves unverified and rejected replies next to later valid evidence',async()=>{
 const {remote,writer}=recorder()
 writer.append(coach(spec.fields[0].question))
 writer.append(client('Unreliable recognition',2),{inputFinal:true})
 writer.append([],{inputRejected:true,atMs:at+3})
 writer.append(coach(spec.fields[0].question,4))
 writer.append(client('A considered outcome',5),{inputFinal:true})
 writer.append([...client('A considered outcome',6),...coach('Thank you.',6)])
 writer.append(client('A separate discussion',7))
 assert.equal(await writer.flush(),true)
 const history=await readNativeDraftHistory({fetcher:remote.fetcher,accountId,sessionId,spec})
 const checked=recheckNativeDraftHistory(sessionId,spec,history)
 assert.equal(checked.rows[0]?.value,'A considered outcome')
 assert.deepEqual(checked.attempts.map(({fieldId,text,state,sequence})=>({fieldId,text,state,sequence})),[
  {fieldId:'goal',text:'Unreliable recognition',state:'recognition_uncertain',sequence:2},
  {fieldId:'goal',text:'A considered outcome',state:'candidate',sequence:5},
  {fieldId:null,text:'A separate discussion',state:'unresolved',sequence:7}
 ])
 assert.equal(checked.attempts[1].questionSequence,4)
 assert.equal(writer.state().reviewed,false)
 writer.close()
})


test('raw field projection distinguishes provisional input from an exact settled reply',async()=>{
 const {writer}=recorder()
 writer.append(coach(spec.fields[0].question))
 writer.append(client('An exact answer',2),{inputFinal:true})
 assert.equal(writer.recheck().attempts[0].settled,false)
 writer.append([...client('An exact answer',3),...coach('Thank you.',3)])
 assert.equal(writer.recheck().attempts[0].settled,true)
 assert.equal(writer.recheck().attempts.length,1)
 assert.equal(await writer.flush(),true)
 writer.close()
})
