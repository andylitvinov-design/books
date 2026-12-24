import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {nativeVerifiedRawReady} from '../lib/coaching/native-verified-promotion.mjs'
import {createNativeDraftRecorder,recoverNativeDraftOutbox,readNativeDraftHistory,recheckNativeDraftHistory,nativeDraftPresentation,nativeDraftSender,nativeDraftCaptureLimitReached} from '../lib/coaching/native-draft-journal.mjs'
import {nativeRuntimeScenarioSpec,nativeRehearsalProtocolSpec,nativeDraftInformationalField,nativeDraftReviewCandidate,createNativeRehearsalCapture,nativeDraftQuestionBinding} from '../lib/coaching/native-rehearsal-protocol.mjs'
import {ACTIVE_EXPRESS_SCENARIO_RELEASE,PREVIOUS_EXPRESS_SCENARIO_RELEASE,TRUST_FIRST_EXPRESS_SCENARIO_RELEASE} from '../lib/coaching/express-scenario-releases.mjs'
import {NATIVE_ATTUNED_CLARITY_EDITION,nativeAttunedClaritySupported} from '../lib/coaching/native-attuned-clarity.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import {nativeMiniScenarioSupported} from '../lib/coaching/express-relax-protocol-identity.mjs'
import {journalWrite} from '../lib/app/daybook-journal-contract.mjs'
import {normalizeNativeDraft,renderNativeDraft} from '../lib/coaching/native-draft-contract.mjs'

const nativeMiniCoachIds=PUBLIC_COACH_PERSONA_IDS.filter(id=>['ru','en'].every(locale=>nativeMiniScenarioSupported(id,locale)))
const attunedCoachIds=PUBLIC_COACH_PERSONA_IDS.filter(id=>['ru','en'].every(locale=>nativeAttunedClaritySupported('clarity','clarity_day_1',id,locale,NATIVE_ATTUNED_CLARITY_EDITION)))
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
function rawHistory(actual,events,{chunkIndex=0,firstSequence=1}={}){
 const meta=normalizeNativeDraft({schema:'HH_NATIVE_DRAFT_V1',sessionId,program:actual.program,courseSessionId:actual.courseSessionId,
  coachId:actual.activeCoachId??actual.coachId??actual.resumeCoachId,locale:actual.locale,version:actual.version,releaseId:actual.releaseId??null,chunkIndex,
  events:events.map((event,index)=>({sequence:firstSequence+index,atMs:at+index,...event}))})
 return [{id:randomUUID(),revision:1,kind:'note',goalId:null,locale:actual.locale,timezone:'UTC',localDay:'2026-12-09',
  tags:['native-draft-v1',sessionId],nativeDraft:meta,text:renderNativeDraft(meta)}]
}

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


for(const properties of [{status:401,code:'AUTH_REQUIRED'},{status:403,code:'ACCESS_DENIED'},{status:409,code:'ACCOUNT_CHANGED'},{code:'ACCOUNT_REVOKED'}]){
 test('native recovery stops all chunk replay on '+properties.code+' and retains the outbox',async()=>{
  const remote=server(),outbox=memoryOutbox()
  remote.setBlocked(true)
  for(const attempt of [sessionId,'00000000-0000-4000-8000-000000000002']){
   const {writer}=recorder({fetcher:remote.fetcher,outbox,sessionId:attempt})
   writer.append(client('Synthetic raw words'))
   await writer.settleLocal();await writer.flush();writer.close()
  }
  assert.equal(outbox.ops.size,2)
  const error=Object.assign(Error(properties.code),properties),calls=[]
  await assert.rejects(recoverNativeDraftOutbox({fetcher:async(path,body,method,options)=>{
   assert.equal(options.accountId,accountId);calls.push([method,body?.id]);throw error
  },accountId,outbox}),value=>value===error)
  assert.equal(calls.length,1);assert.equal(outbox.ops.size,2)
  // A later independently authorized recovery may resume exact operations.
  remote.setBlocked(false)
  assert.deepEqual(await recoverNativeDraftOutbox({fetcher:remote.fetcher,accountId,outbox}),{recovered:2,blocked:[]})
  assert.equal(outbox.ops.size,0)
 })
}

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

for(const locale of ['en','ru'])for(const personaId of nativeMiniCoachIds){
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

test('unmatched Mini opening cannot strand later independently bound information in every executable edition or coach',()=>{
 for(const personaId of nativeMiniCoachIds)for(const locale of ['ru','en'])
 for(const release of personaId==='caesar'?[undefined]:[ACTIVE_EXPRESS_SCENARIO_RELEASE,TRUST_FIRST_EXPRESS_SCENARIO_RELEASE,PREVIOUS_EXPRESS_SCENARIO_RELEASE]){
  const actual=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{personaId,relaxPreferences:true,compactExpress:true,...(release?{scenarioReleaseId:release}:{})})
  const label=personaId+' '+locale+' '+(release??'caesar'),information=actual.fields.filter(field=>nativeDraftInformationalField(actual,field))
  const events=[{coach:locale==='ru'?'Неполностью распознанное вступление.':'An incompletely recognized introduction.'},{client:locale==='ru'?'Да.':'Yes.'}]
  for(const field of information)events.push({coach:field.question},{client:field.options[0].value,inputFinal:true})
  const permission=actual.fields.find(field=>field.id==='practice_permission')
  events.push({coach:permission.question},{client:permission.options[0].value},{coach:locale==='ru'?'Спасибо.':'Thank you.'})
  const history=rawHistory(actual,events),original=structuredClone(history),checked=recheckNativeDraftHistory(sessionId,actual,history)
  assert.deepEqual(checked.rows.map(row=>row.fieldId),information.map(field=>field.id),label)
  for(const field of information){
   assert.equal(checked.rows.find(row=>row.fieldId===field.id)?.value,field.options[0].value,label+' '+field.id)
   assert.equal(checked.rows.find(row=>row.fieldId===field.id)?.status,'candidate')
  }
  assert.ok(checked.rows.some(row=>row.fieldId==='neutral_anchor'),'named variant is reviewable information')
  assert.ok(!checked.rows.some(row=>/permission|readiness|credit/u.test(row.fieldId)),label)
  assert.equal(Object.hasOwn(checked,'resumeCursor'),false);assert.equal(Object.hasOwn(checked,'entryCheck'),false)
  assert.deepEqual(history,original,'rechecking never edits literal history')
  const runtime=createNativeRehearsalCapture(sessionId,actual)
  for(const event of events)runtime.observe({...(event.client?{inputTranscription:{text:event.client,finished:true}}:{}),...(event.coach?{outputTranscription:{text:event.coach}}:{}),turnComplete:true},at)
  assert.deepEqual(runtime.snapshot().rows,[],label+' runtime remains gated by the unresolved opening')
  assert.equal(runtime.canPractice?.(),false,label)
  if(release){
   const wrong=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{personaId,relaxPreferences:true,compactExpress:true,
    scenarioReleaseId:release===ACTIVE_EXPRESS_SCENARIO_RELEASE?PREVIOUS_EXPRESS_SCENARIO_RELEASE:ACTIVE_EXPRESS_SCENARIO_RELEASE})
   assert.throws(()=>recheckNativeDraftHistory(sessionId,wrong,history),/NATIVE_DRAFT_SCOPE/)
  }
 }
})

test('Deep Rest finish remains an ordered gate while Trust First information and legacy followup stay reviewable',()=>{
 for(const personaId of nativeMiniCoachIds.filter(id=>id!=='caesar'))for(const locale of ['ru','en']){
  const options={personaId,relaxPreferences:true,compactExpress:true}
  const current=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,options)
  const historical=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{...options,scenarioReleaseId:TRUST_FIRST_EXPRESS_SCENARIO_RELEASE})
  const finish=current.fields.find(field=>field.id==='practice_followup')
  assert.ok(finish);assert.equal(nativeDraftInformationalField(current,finish),false)
  assert.equal(nativeDraftReviewCandidate(current,finish.question,finish.options[0].value),null)
  const unbound=rawHistory(current,[{coach:locale==='ru'?'Нераспознанное вступление.':'Unrecognized introduction.'},
   {client:locale==='ru'?'Да.':'Yes.'},{coach:finish.question},{client:finish.options[0].value}])
  assert.deepEqual(recheckNativeDraftHistory(sessionId,current,unbound).rows,[],'independent finish words never bypass the ordered opening')
  const events=['start_permission','opening_preference','neutral_anchor','practice_permission','practice_feedback','practice_followup'].flatMap(id=>{
   const field=current.fields.find(field=>field.id===id)
   return [{coach:field.question},{client:field.options[0].value}]
  })
  assert.equal(recheckNativeDraftHistory(sessionId,current,rawHistory(current,events)).rows.find(row=>row.fieldId===finish.id)?.value,finish.options[0].value,
   'the original ordered validator still retains an actual finish reply')
  for(const id of ['opening_preference','neutral_anchor','practice_feedback']){
   const field=historical.fields.find(field=>field.id===id)
   assert.equal(nativeDraftInformationalField(historical,field),true)
   assert.equal(nativeDraftReviewCandidate(historical,field.question,field.options[0].value)?.value,field.options[0].value)
  }
  const legacy=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini',locale,{...options,compactExpress:false})
  const followup=legacy.fields.find(field=>field.id==='practice_followup')
  assert.ok(followup);assert.equal(nativeDraftInformationalField(legacy,followup),true)
  assert.equal(nativeDraftReviewCandidate(legacy,followup.question,followup.options[0].value)?.value,followup.options[0].value)
 }
})

test('Attuned Clarity rechecks delivered informational questions without replaying its opening gate',()=>{
 for(const personaId of attunedCoachIds)for(const locale of ['ru','en']){
  const actual=nativeRehearsalProtocolSpec('clarity','clarity_day_1',locale,{personaId,dialogueEdition:NATIVE_ATTUNED_CLARITY_EDITION})
  const fields=actual.fields.slice(0,2),value=locale==='ru'?'Нейтральный пример':'A neutral example'
  const events=[{coach:locale==='ru'?'Нераспознанное вступление.':'Unrecognized introduction.'},{client:locale==='ru'?'Да.':'Yes.'},
   ...fields.flatMap(field=>[{coach:field.question},{client:value}])]
  const checked=recheckNativeDraftHistory(sessionId,actual,rawHistory(actual,events))
  assert.deepEqual(checked.rows.map(row=>row.fieldId),fields.map(field=>field.id),personaId+' '+locale)
  const runtime=createNativeRehearsalCapture(sessionId,actual)
  for(const event of events)runtime.observe({...(event.client?{inputTranscription:{text:event.client,finished:true}}:{}),...(event.coach?{outputTranscription:{text:event.coach}}:{}),turnComplete:true},at)
  assert.deepEqual(runtime.snapshot().rows,[])
 }
})

test('independent review requires a unique delivered question and the existing literal field validator',()=>{
 const question=spec.fields[0].question,answer='A considered outcome'
 assert.equal(nativeDraftReviewCandidate(spec,'Thank you. '+question,answer)?.value,answer)
 for(const invalid of ['An unrelated question?',`“${question}”`,question+' '+question,'Could we continue? '+question])
  assert.equal(nativeDraftReviewCandidate(spec,invalid,answer),null,invalid)
 for(const invalid of ['Could you repeat?','No, not that.','not sure','stop','"An alleged answer"','https://example.test','name@example.test','Несовместимая расшифровка'])
  assert.equal(nativeDraftReviewCandidate(spec,question,invalid),null,invalid)
 assert.equal(nativeDraftReviewCandidate(spec,question,answer,{rejected:true}),null)
 assert.equal(nativeDraftReviewCandidate(spec,question,'skip')?.status,'skipped')
 const rating={...spec,fields:[{id:'comfort',label:'Comfort',question:'What is the sample comfort rating from zero to ten?',kind:'rating',stage:'situation'}]}
 for(const answer of ['six','6 out of 10'])assert.equal(nativeDraftReviewCandidate(rating,rating.fields[0].question,answer)?.value,'6')
 assert.equal(nativeDraftReviewCandidate(rating,rating.fields[0].question,'eleven'),null)
 for(const id of ['start_permission','practice_permission','resume_readiness','completion_readiness','practice_credit','review_approval','explicit_consent']){
  const gate={...spec,fields:[{...spec.fields[0],id}]}
  assert.equal(nativeDraftReviewCandidate(gate,question,answer),null,id)
 }
})

test('an invalid, incomplete or rejected latest correction never restores an obsolete draft candidate',()=>{
 const question=spec.fields[0].question,old='A previous outcome'
 for(const latest of [{client:'not sure'},{client:'No, not that.'},{client:'"Quoted words"'},{client:'A partial new out',inputIncomplete:true}]){
  const history=rawHistory(spec,[{coach:question},{client:old},{coach:question},latest,{coach:'Please clarify.'},{client:'Unbound continuation'}])
  assert.deepEqual(recheckNativeDraftHistory(sessionId,spec,history).rows,[],JSON.stringify(latest))
  assert.ok(history[0].text.includes(old));assert.ok(history[0].text.includes(latest.client))
 }
 for(const ending of [[{inputRejected:true}],[{client:'A partial correction',inputIncomplete:true}],
  [{coach:'Thank you.'},{inputRejected:true}]]){
  const history=rawHistory(spec,[{coach:question},{client:'Tentatively recognized reply',inputFinal:true},...ending])
  assert.deepEqual(recheckNativeDraftHistory(sessionId,spec,history).rows,[],JSON.stringify(ending))
 }
 const repaired=rawHistory(spec,[{coach:question},{client:old,inputFinal:true},{inputRejected:true},{coach:question},{client:'A verified new outcome',inputFinal:true},{coach:'Thank you.'}])
 assert.equal(recheckNativeDraftHistory(sessionId,spec,repaired).rows[0]?.value,'A verified new outcome')
})

test('missing recognition for a new question cannot invalidate a different previous answer',()=>{
 const second={id:'resources',label:'Resources',question:'What general resource could support this example?',kind:'text',stage:'situation'},actual={...spec,fields:[...spec.fields,second]}
 for(const question of [second.question,'An unrelated newly delivered question?']){
  const history=rawHistory(actual,[{coach:spec.fields[0].question},{client:'A retained outcome'},{coach:question},{inputRejected:true},{client:'Unbound reply'}])
  assert.deepEqual(recheckNativeDraftHistory(sessionId,actual,history).rows.map(row=>[row.fieldId,row.value]),[['goal','A retained outcome']],question)
 }
 const late=rawHistory(actual,[{coach:spec.fields[0].question},{client:'Rejected late',inputFinal:true},{coach:'Thank you.'},{inputRejected:true}])
 assert.deepEqual(recheckNativeDraftHistory(sessionId,actual,late).rows,[])
})

test('incomplete captions are stored verbatim, never reviewed, and cannot bind a later unasked answer',async()=>{
 const {remote,writer}=recorder()
 writer.append(coach(spec.fields[0].question));assert.equal(writer.append(client('A partly recognized outc'),{inputIncomplete:true}),true)
 writer.append(client('A later unbound answer',3),{inputFinal:true})
 assert.equal(await writer.flush(),true)
 const history=await readNativeDraftHistory({fetcher:remote.fetcher,accountId,sessionId,spec})
 assert.equal(history[0].nativeDraft.events[1].inputIncomplete,true)
 assert.ok(history[0].text.includes('A partly recognized outc'));assert.ok(history[0].text.includes('incomplete recognition'))
 assert.deepEqual(recheckNativeDraftHistory(sessionId,spec,history).rows,[])
 writer.close()
})

test('a sequence gap breaks question binding while a later complete pair remains independently reviewable',()=>{
 const first=rawHistory(spec,[{coach:spec.fields[0].question}])
 const gap=rawHistory(spec,[{client:'Must remain unbound'},{coach:spec.fields[0].question},{client:'An independently bound outcome'}],{chunkIndex:1,firstSequence:3})
 const review=recheckNativeDraftHistory(sessionId,spec,[...first,...gap])
 assert.equal(review.rows[0]?.value,'An independently bound outcome');assert.equal(review.fieldEvidence.goal.sequence,5)
 assert.equal(review.events,4);assert.equal(review.lastSequence,5)
 const {writer}=recorder({history:[...first,...gap]})
 const shot=createNativeRehearsalCapture(sessionId,spec).snapshot()
 const show=checked=>nativeDraftPresentation(shot,checked,{eventCount:writer.state().eventCount})
 assert.equal(show(review).draftAttempts.length,2)
 assert.equal(show(review).rows[0].value,'An independently bound outcome')
 assert.equal(nativeVerifiedRawReady({savedEntryCheck:'ok',entryCheck:'ok'},writer.state()),false)
 writer.append(coach(spec.fields[0].question,6));writer.append(client('A newer outcome',7))
 assert.equal(show(review),shot,'older recheck must not replace live input')
 const updated=show(writer.recheck())
 assert.equal(updated.draftAttempts.length,3);assert.equal(updated.rows[0].value,'A newer outcome')
 writer.close()
})

test('overlapping chunk sequence numbers cannot assign the same raw evidence twice',()=>{
 const first=rawHistory(spec,[{coach:spec.fields[0].question},{client:'First answer'}])
 for(const firstSequence of [1,2]){
  const duplicate=rawHistory(spec,[{coach:spec.fields[0].question},{client:'Another answer'}],{chunkIndex:1,firstSequence})
  assert.throws(()=>recheckNativeDraftHistory(sessionId,spec,[...duplicate,...first]),/NATIVE_DRAFT_SCOPE/)
 }
})

test('older draft history remains reachable beyond twenty full diary pages and stops at its canonical attempt',async()=>{
 const source=rawHistory(spec,[{coach:spec.fields[0].question},{client:'A retained older outcome'}])[0]
 const pages=Array.from({length:22},()=>Array.from({length:50},()=>({id:randomUUID(),tags:['unrelated-note'],text:'Unrelated diary content'})))
 pages[21][10]=source
 pages.push([{id:sessionId,tags:['native-practice']},{id:randomUUID(),tags:[]}])
 let calls=0;const paths=[]
 const fetcher=async(path,body,method,scope)=>{
  assert.equal(body,undefined);assert.equal(method,'GET');assert.equal(scope.accountId,accountId)
  paths.push(path);const entries=pages[calls++];assert.ok(entries,'do not read older than the canonical attempt')
  return {entries,nextCursor:entries.at(-1).id}
 }
 const history=await readNativeDraftHistory({fetcher,accountId,sessionId,spec})
 assert.equal(calls,23);assert.deepEqual(history,[source]);assert.equal(recheckNativeDraftHistory(sessionId,spec,history).rows[0]?.value,'A retained older outcome')
 for(let index=1;index<paths.length;index++)assert.equal(new URLSearchParams(paths[index].split('?')[1]).get('before'),pages[index-1].at(-1).id)
})

test('rate limiting retries only the same current page with bounded abortable delays and keeps collected chunks',async()=>{
 const first=rawHistory(spec,[{coach:spec.fields[0].question}])[0],second=rawHistory(spec,[{client:'A later reply'}],{chunkIndex:1,firstSequence:2})[0]
 const delays=[],paths=[];let retries=0
 const fetcher=async(path,body,method,scope)=>{
  paths.push(path);assert.equal(scope.accountId,accountId);assert.equal(method,'GET')
  if(!path.includes('&before='))return {entries:[first],nextCursor:first.id}
  if(retries++<3)throw Object.assign(Error('RATE_LIMITED'),{status:429,code:'RATE_LIMITED'})
  return {entries:[second],nextCursor:null}
 }
 const history=await readNativeDraftHistory({fetcher,accountId,sessionId,spec,wait:async ms=>{delays.push(ms)}})
 assert.deepEqual(history,[first,second]);assert.deepEqual(delays,[15000,30000,30000]);assert.equal(paths.length,5)
 assert.equal(new Set(paths.slice(1)).size,1,'a retry cannot restart from the newest page')
 assert.equal(recheckNativeDraftHistory(sessionId,spec,history).rows[0]?.value,'A later reply')
 let calls=0
 await assert.rejects(readNativeDraftHistory({accountId,sessionId,spec,wait:async()=>{},fetcher:async()=>{calls++;throw Object.assign(Error('RATE_LIMITED'),{status:429})}}),/RATE_LIMITED/)
 assert.equal(calls,4,'a continuously blocked endpoint returns a visible failure after bounded retries')
 for(const status of [401,403,404,409,500]){
  calls=0
  await assert.rejects(readNativeDraftHistory({accountId,sessionId,spec,wait:()=>assert.fail('only an explicit 429 may wait'),fetcher:async()=>{calls++;throw Object.assign(Error('READ_FAILED'),{status})}}),/READ_FAILED/)
  assert.equal(calls,1)
 }
})

test('history pagination rejects looping or forged cursors and duplicate raw chunks',async()=>{
 const entry={id:randomUUID(),tags:[]}
 for(const page of [{entries:[],nextCursor:entry.id},{entries:[entry],nextCursor:randomUUID()},{entries:[entry],nextCursor:'invalid'},
  {entries:[null],nextCursor:null},{entries:[{id:'invalid'}],nextCursor:null}])
  await assert.rejects(readNativeDraftHistory({accountId,sessionId,spec,fetcher:async()=>page}),/NATIVE_DRAFT_READ/)
 let calls=0
 await assert.rejects(readNativeDraftHistory({accountId,sessionId,spec,fetcher:async()=>{calls++;return {entries:[entry],nextCursor:entry.id}}}),/NATIVE_DRAFT_READ/)
 assert.equal(calls,2)
 const source=rawHistory(spec,[{client:'Literal words'}])[0]
 await assert.rejects(readNativeDraftHistory({accountId,sessionId,spec,fetcher:async()=>({entries:[source,{...source,id:randomUUID()}],nextCursor:null})}),/NATIVE_DRAFT_SCOPE/)
})

test('account cancellation aborts paging after a response and during a real rate-limit wait',async()=>{
 const controller=new AbortController();let calls=0
 await assert.rejects(readNativeDraftHistory({accountId,sessionId,spec,signal:controller.signal,fetcher:async(_path,_body,_method,scope)=>{
  calls++;assert.equal(scope.signal.aborted,false);controller.abort();assert.equal(scope.signal.aborted,true);return {entries:[],nextCursor:null}
 }}),/NATIVE_DRAFT_CANCELLED/)
 assert.equal(calls,1)
 calls=0
 await assert.rejects(readNativeDraftHistory({accountId,sessionId,spec,signal:controller.signal,fetcher:async()=>{calls++;assert.fail('no read after owner cancellation')}}),/NATIVE_DRAFT_CANCELLED/)
 assert.equal(calls,0)
 const waiting=new AbortController()
 await assert.rejects(readNativeDraftHistory({accountId,sessionId,spec,signal:waiting.signal,fetcher:async()=>{
  calls++;setImmediate(()=>waiting.abort());throw Object.assign(Error('RATE_LIMITED'),{status:429})
 }}),/NATIVE_DRAFT_CANCELLED/)
 assert.equal(calls,1,'aborted delay cannot send the next request')
})

test('the capacity warning reserves two full final captions and retains any refused append for owner inspection',async()=>{
 const prior=rawHistory(spec,[{client:'Last ordinary chunk'}],{chunkIndex:61})
 const {writer,remote}=recorder({history:prior})
 assert.equal(nativeDraftCaptureLimitReached(prior),true);assert.equal(writer.state().captureLimitReached,true)
 assert.equal(nativeDraftCaptureLimitReached(rawHistory(spec,[{client:'One earlier chunk'}],{chunkIndex:60})),false)
 assert.equal(writer.append(client('c'.repeat(8000),10),{inputFinal:true}),true)
 assert.equal(writer.append(coach('h'.repeat(8000),11)),true)
 assert.equal(await writer.flush(),true)
 const stored=[...remote.entries.values()].sort((a,b)=>a.nativeDraft.chunkIndex-b.nativeDraft.chunkIndex)
 assert.deepEqual(stored.map(entry=>entry.nativeDraft.chunkIndex),[62,63])
 assert.equal(stored[0].nativeDraft.events[0].client,'c'.repeat(8000));assert.equal(stored[1].nativeDraft.events[0].coach,'h'.repeat(8000))
 const refused='z'.repeat(8000)
 assert.equal(writer.append(client(refused,12),{inputIncomplete:true}),false)
 assert.equal(writer.state().unrecordedCount,1);assert.equal(writer.state().fullyRetained,false);assert.equal(writer.canTransfer(),false)
 assert.equal(writer.pendingCapture()[0].client,refused);assert.equal(writer.pendingCapture()[0].inputIncomplete,true)
 const exposed=writer.pendingCapture();exposed[0].client='Changed outside the writer'
 assert.equal(writer.pendingCapture()[0].client,refused)
 assert.equal(await writer.flush(),false);assert.equal(writer.state().state,'error')
 writer.close();assert.equal(writer.pendingCapture()[0].client,refused,'closing never erases unrecorded literal data')
 assert.equal(await writer.flush(),false);assert.equal(writer.pendingCapture().length,1)
})

test('a transient append failure retries exact immutable captions in original order under the original owner',async()=>{
 let broken=true
 const {writer,remote}=recorder({newId:()=>{if(broken)throw Error('LOCAL_ID_UNAVAILABLE');return randomUUID()}})
 const first=client('Original first words',10)
 assert.equal(writer.append(first,{inputFinal:true}),false)
 first[0].text='Changed caller object'
 assert.equal(writer.append(coach('Original delivered words',11)),false)
 assert.deepEqual(writer.pendingCapture().map(event=>event.client??event.coach),['Original first words','Original delivered words'])
 assert.equal(writer.canTransfer(),false);assert.equal(writer.state().unrecordedCount,2)
 assert.equal(await writer.flush(),false);assert.equal(remote.entries.size,0)
 broken=false
 assert.equal(await writer.flush(),true)
 const history=writer.history(),events=history.flatMap(entry=>entry.nativeDraft.events)
 assert.deepEqual(events.map(event=>event.client??event.coach),['Original first words','Original delivered words'])
 assert.deepEqual(events.map(event=>event.sequence),[1,2]);assert.deepEqual(events.map(event=>event.atMs),[at+10,at+11])
 assert.equal(events[0].inputFinal,true);assert.deepEqual(writer.pendingCapture(),[])
 assert.equal(writer.state().fullyRetained,true);assert.equal(writer.canTransfer(),true)
 writer.close()
})

test('a hung history GET times out, aborts transport and cannot later produce candidates',async()=>{
 let transport,complete,calls=0
 const request=readNativeDraftHistory({accountId,sessionId,spec,timeoutMs:5,fetcher:async(_path,_body,_method,scope)=>{
  calls++;transport=scope.signal;return new Promise(resolve=>{complete=resolve})
 }})
 await assert.rejects(request,/NATIVE_DRAFT_TIMEOUT/);assert.equal(transport.aborted,true);assert.equal(calls,1)
 complete({entries:rawHistory(spec,[{coach:spec.fields[0].question},{client:'Late data cannot settle the rejected read'}]),nextCursor:null})
 await assert.rejects(request,/NATIVE_DRAFT_TIMEOUT/);assert.equal(calls,1)
 const cancelled=new AbortController();let rejectedTransport
 await assert.rejects(readNativeDraftHistory({accountId,sessionId,spec,signal:cancelled.signal,timeoutMs:500,fetcher:async(_path,_body,_method,scope)=>{
  rejectedTransport=scope.signal;setImmediate(()=>cancelled.abort());return new Promise(()=>{})
 }}),/NATIVE_DRAFT_CANCELLED/)
 assert.equal(rejectedTransport.aborted,true)
})

test('local ID failures cannot partially mutate a chunk or duplicate a sequence during literal retry',async()=>{
 for(const failAt of [2,3]){
  let generated=0
  const {writer}=recorder({newId:()=>{generated++;if(generated===failAt)throw Error('LOCAL_ID_UNAVAILABLE');return randomUUID()}})
  if(failAt===3){assert.equal(writer.append(client('Previously retained source')),true);await writer.flush()}
  assert.equal(writer.append(client('Retained once after ID failure',2)),false)
  assert.equal(writer.history().flatMap(entry=>entry.nativeDraft.events).length,failAt===3?1:0)
  assert.equal(await writer.flush(),true)
  const events=writer.history().flatMap(entry=>entry.nativeDraft.events)
  assert.equal(events.filter(event=>event.client==='Retained once after ID failure').length,1)
  assert.equal(new Set(events.map(event=>event.sequence)).size,events.length)
  assert.deepEqual(writer.pendingCapture(),[]);writer.close()
 }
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

test('draft history consumes each observed question once and keeps independent identical replies',()=>{
 for(const finalized of [false,true]){
  const history=rawHistory(spec,[{coach:spec.fields[0].question},
   {client:'A considered outcome',...(finalized?{inputFinal:true}:{})},
   ...(finalized?[{client:'A considered outcome'}]:[]),
   {client:'A considered outcome'},{client:'A separate discussion'}])
  const checked=recheckNativeDraftHistory(sessionId,spec,history)
  assert.equal(checked.rows[0]?.value,'A considered outcome')
  assert.deepEqual(checked.attempts.map(({fieldId,questionSequence,text,state})=>({fieldId,questionSequence,text,state})),[
   {fieldId:'goal',questionSequence:1,text:'A considered outcome',state:'candidate'},
   {fieldId:null,questionSequence:null,text:'A considered outcome',state:'unresolved'},
   {fieldId:null,questionSequence:null,text:'A separate discussion',state:'unresolved'}
  ])
 }
})

test('incomplete input stays uncertain, retains every literal variant and clears the question binding',()=>{
 for(const finalized of [false,true]){
  const history=rawHistory(spec,[{coach:spec.fields[0].question},
   ...(finalized?[{client:'Earlier recognized fragment',inputFinal:true}]:[]),
   {client:'An unfinished literal thought',inputIncomplete:true},
   {client:'Another unfinished fragment',inputIncomplete:true},
   {client:'A separate discussion'}])
  const original=structuredClone(history),checked=recheckNativeDraftHistory(sessionId,spec,history)
  assert.deepEqual(checked.rows,[])
  assert.deepEqual(checked.attempts.map(({fieldId,text,state})=>({fieldId,text,state})),[
   ...(finalized?[{fieldId:'goal',text:'Earlier recognized fragment',state:'recognition_uncertain'}]:[]),
   {fieldId:'goal',text:'An unfinished literal thought',state:'recognition_uncertain'},
   {fieldId:null,text:'Another unfinished fragment',state:'recognition_uncertain'},
   {fieldId:null,text:'A separate discussion',state:'unresolved'}
  ])
  assert.deepEqual(history,original,'review annotations cannot mutate the immutable raw source')
 }
})

test('late rejection marks the original finalized reply after its duplicate paired completion',()=>{
 for(const response of [null,'Thank you.']){
  const history=rawHistory(spec,[{coach:spec.fields[0].question},
   {client:'An earlier caption',inputFinal:true},{client:'A considered outcome',inputFinal:true},
   {client:'A considered outcome',...(response?{coach:response}:{})},{inputRejected:true}])
  const checked=recheckNativeDraftHistory(sessionId,spec,history)
  assert.deepEqual(checked.rows,[])
  assert.deepEqual(checked.attempts.map(({text,state,sequence})=>({text,state,sequence})),[
   {text:'An earlier caption',state:'recognition_uncertain',sequence:2},
   {text:'A considered outcome',state:'recognition_uncertain',sequence:3}
  ])
 }
})

test('rejection of a newly paired question never marks the previous answer uncertain',()=>{
 const actual={...spec,fields:[...spec.fields,{id:'support',label:'Support',question:'What general support would help?',kind:'text',stage:'situation'}]}
 for(const finalized of [false,true]){
  const history=rawHistory(actual,[{coach:actual.fields[0].question},
   ...(finalized?[{client:'A considered outcome',inputFinal:true}]:[]),
   {client:'A considered outcome',coach:actual.fields[1].question},{inputRejected:true},
   {client:'A separate discussion'}])
  const checked=recheckNativeDraftHistory(sessionId,actual,history)
  assert.equal(checked.rows[0]?.fieldId,'goal');assert.equal(checked.rows[0]?.value,'A considered outcome')
  assert.deepEqual(checked.attempts.map(({fieldId,text,state})=>({fieldId,text,state})),[
   {fieldId:'goal',text:'A considered outcome',state:'candidate'},
   {fieldId:null,text:'A separate discussion',state:'unresolved'}
  ])
 }
})

test('a separate coach turn clears the prior rejection target and final-only completion consumes its question',()=>{
 const history=rawHistory(spec,[{coach:spec.fields[0].question},
  {client:'A considered outcome',inputFinal:true},{coach:'Thank you.'},
  {coach:'A separate coaching comment.'},{inputRejected:true},{client:'A separate discussion'}])
 const checked=recheckNativeDraftHistory(sessionId,spec,history)
 assert.equal(checked.rows[0]?.value,'A considered outcome')
 assert.deepEqual(checked.attempts.map(({fieldId,text,state})=>({fieldId,text,state})),[
  {fieldId:'goal',text:'A considered outcome',state:'candidate'},
  {fieldId:null,text:'A separate discussion',state:'unresolved'}
 ])
})

test('Clarity coach handover clears an unanswered question and allows later independently bound evidence',()=>{
 for(const dialogueEdition of [null,NATIVE_ATTUNED_CLARITY_EDITION])for(const locale of ['ru','en']){
  const first=nativeRehearsalProtocolSpec('clarity','clarity_day_1',locale,{personaId:'mira',dialogueEdition})
  const next=nativeRehearsalProtocolSpec('clarity','clarity_day_1',locale,{personaId:'merlin',dialogueEdition})
  const values=locale==='ru'?['Нейтральная ситуация','Отдельное замечание','Спокойное состояние']:['A neutral situation','A separate discussion','A calm state']
  const previous=rawHistory(first,[{coach:first.fields[0].question},{client:values[0]},{coach:first.fields[1].question}])
  const unbound=rawHistory(next,[{client:values[1]}],{chunkIndex:1,firstSequence:4})
  const checked=recheckNativeDraftHistory(sessionId,next,[...previous,...unbound])
  assert.deepEqual(checked.rows.map(row=>[row.fieldId,row.value]),[[first.fields[0].id,values[0]]])
  assert.equal(checked.attempts.at(-1).fieldId,null);assert.equal(checked.attempts.at(-1).questionSequence,null)
  const continued=rawHistory(next,[{client:values[1]},{coach:next.fields[1].question},{client:values[2]}],{chunkIndex:1,firstSequence:4})
  const after=recheckNativeDraftHistory(sessionId,next,[...previous,...continued])
  assert.deepEqual(after.rows.map(row=>[row.fieldId,row.value]),[[first.fields[0].id,values[0]],[next.fields[1].id,values[2]]])
  assert.equal(after.fieldEvidence[next.fields[1].id].sequence,6)
  assert.equal(after.attempts.at(-1).questionSequence,5)
 }
})

test('contiguous coach handover preserves a valid previous final caption without inheriting its question',()=>{
 for(const dialogueEdition of [null,NATIVE_ATTUNED_CLARITY_EDITION])for(const locale of ['ru','en']){
  const first=nativeRehearsalProtocolSpec('clarity','clarity_day_1',locale,{personaId:'mira',dialogueEdition})
  const next=nativeRehearsalProtocolSpec('clarity','clarity_day_1',locale,{personaId:'merlin',dialogueEdition})
  const answer=locale==='ru'?'Нейтральная ситуация':'A neutral situation',unbound=locale==='ru'?'Отдельное замечание':'A separate discussion'
  const rejected=locale==='ru'?'Повторите вопрос':'Could you repeat?'
  for(const variant of ['valid','invalid','rejected','incomplete','gap']){
   const events=[{coach:first.fields[0].question},{client:variant==='invalid'?rejected:answer,
    ...(variant==='incomplete'?{inputIncomplete:true}:{inputFinal:true})},...(variant==='rejected'?[{inputRejected:true}]:[])]
   const previous=rawHistory(first,events),following=rawHistory(next,[{client:unbound}],{chunkIndex:1,firstSequence:events.length+1+(variant==='gap'?1:0)})
   const history=[...previous,...following],literal=structuredClone(history),checked=recheckNativeDraftHistory(sessionId,next,history)
   assert.deepEqual(checked.rows.map(row=>[row.fieldId,row.value]),variant==='valid'?[[first.fields[0].id,answer]]:[],locale+' '+variant)
   assert.equal(checked.attempts.at(-1).fieldId,null,locale+' '+variant)
   if(variant==='valid'){
    assert.equal(checked.fieldEvidence[first.fields[0].id].sequence,2)
    assert.equal(checked.attempts[0].state,'candidate')
   }
   assert.deepEqual(history,literal)
  }
 }
})

test('new-coach rejection and unbound correction cannot remove a previously proven Clarity answer',()=>{
 const first=nativeRehearsalProtocolSpec('clarity','clarity_day_1','en',{personaId:'mira',dialogueEdition:NATIVE_ATTUNED_CLARITY_EDITION})
 const next=nativeRehearsalProtocolSpec('clarity','clarity_day_1','en',{personaId:'merlin',dialogueEdition:NATIVE_ATTUNED_CLARITY_EDITION})
 for(const event of [{inputRejected:true},{client:'No, not that.'}]){
  const previous=rawHistory(first,[{coach:first.fields[0].question},{client:'A neutral situation'}])
  const following=rawHistory(next,[event],{chunkIndex:1,firstSequence:3})
  const checked=recheckNativeDraftHistory(sessionId,next,[...previous,...following])
  assert.deepEqual(checked.rows.map(row=>[row.fieldId,row.value]),[[first.fields[0].id,'A neutral situation']])
  assert.equal(checked.attempts[0].state,'candidate')
 }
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

test('only an exact completed client reply settles raw evidence across lifecycle and rejection boundaries',()=>{
 const prefix=[{coach:spec.fields[0].question},{client:'Original caption',inputFinal:true}]
 for(const [name,ending,settled] of [
  ['completion',[{client:'Original caption'}],true],
  ['coach-only',[{coach:'Thank you.'}],false],
  ['interrupted pair',[{client:'Original caption',coach:'A fragment',coachInterrupted:true}],false],
  ['incomplete',[{client:'Original caption continued',inputIncomplete:true}],false],
  ['rejected final',[{inputRejected:true}],false],
  ['late rejection',[{client:'Original caption'},{inputRejected:true}],false]
 ]){
  const checked=recheckNativeDraftHistory(sessionId,spec,rawHistory(spec,[...prefix,...ending]))
  assert.equal(checked.attempts[0].settled,settled,name)
  if(name==='incomplete')assert.ok(checked.attempts.every(attempt=>attempt.settled===false))
 }
 const variants=recheckNativeDraftHistory(sessionId,spec,rawHistory(spec,[...prefix,
  {client:'Final corrected caption',inputFinal:true},{client:'Final corrected caption'}]))
 assert.deepEqual(variants.attempts.map(attempt=>[attempt.text,attempt.settled]),[['Original caption',false],['Final corrected caption',true]])
 const first=rawHistory(spec,prefix),next=rawHistory({...spec,resumeCoachId:'merlin'},[{coach:'Thank you.'}],{chunkIndex:1,firstSequence:3})
 const handover=recheckNativeDraftHistory(sessionId,spec,[...first,...next])
 assert.equal(handover.rows[0]?.value,'Original caption','the old final remains available for manual review')
 assert.equal(handover.attempts[0].settled,false,'coach handover cannot invent a completed client turn')
})


test('reviewed informational wording variants bind the same live and draft field and require settled source evidence',async()=>{
 const {nativeVerifiedEvidence}=await import('../lib/coaching/native-verified-promotion.mjs')
 for(const personaId of PUBLIC_COACH_PERSONA_IDS)for(const dialogueEdition of (attunedCoachIds.includes(personaId)?[null,NATIVE_ATTUNED_CLARITY_EDITION]:[null]))for(const [locale,question,answer] of [
  ['ru','Какую часть этой темы можно рассмотреть подробнее?','Обычное распределение времени'],
  ['en','What part of this topic could we explore in more detail?','Everyday time management']
 ]){
  const actual=nativeRehearsalProtocolSpec('clarity','clarity_day_1',locale,{personaId,dialogueEdition})
  const field=actual.fields.find(f=>f.id==='situation')
  assert.ok(field)
  const spoken=(locale==='ru'?'Спасибо за пояснение. ':'Thank you for explaining. ')+question
  assert.equal(nativeDraftQuestionBinding(actual,spoken)?.binding,'wording_variant')
  const capture=createNativeRehearsalCapture(sessionId,actual,{resumeCursor:'f'+actual.fields.indexOf(field),navigationConfirmed:true})
  capture.observe({outputTranscription:{text:spoken},turnComplete:true},at)
  capture.observe({inputTranscription:{text:answer,finished:true},turnComplete:true},at+1)
  assert.equal(capture.snapshot().rows.find(row=>row.fieldId===field.id)?.value,answer,personaId+' '+locale)
  const history=rawHistory(actual,[{coach:spoken},{client:answer,inputFinal:true},{client:answer}])
  const checked=recheckNativeDraftHistory(sessionId,actual,history)
  assert.equal(checked.rows.length,1)
  assert.equal(checked.rows[0].fieldId,field.id)
  assert.equal(checked.rows[0].value,answer)
  assert.equal(checked.fieldEvidence[field.id].binding,'wording_variant')
  assert.equal(checked.attempts[0].fieldId,field.id)
  assert.equal(checked.attempts[0].settled,true)
  assert.equal(nativeDraftPresentation(createNativeRehearsalCapture(sessionId,actual).snapshot(),checked).rows[0].value,answer)
  assert.equal(nativeVerifiedEvidence(actual,checked.rows[0],{eventCount:3,recheck:checked},()=>true),2)
  const provisional=recheckNativeDraftHistory(sessionId,actual,rawHistory(actual,[{coach:spoken},{client:answer,inputFinal:true}]))
  assert.equal(nativeVerifiedEvidence(actual,provisional.rows[0],{eventCount:2,recheck:provisional},()=>true),null,'an ASR final without actual turn settlement is still unverified')
  for(const binding of ['paraphrase','unknown']){
   const untrusted={...checked,fieldEvidence:{[field.id]:{...checked.fieldEvidence[field.id],binding}}}
   assert.equal(nativeVerifiedEvidence(actual,checked.rows[0],{eventCount:3,recheck:untrusted},()=>true),null,'legacy or unknown associations are not reviewed wording variants')
  }
  for(const invalid of [question+' '+question,'“'+question+'”',locale==='ru'?'Например. '+question:'For example. '+question,
   ...(locale==='ru'?['Он спросил. ','Если бы мы спросили. ']:['She asked. ','If someone asked. ']).map(prefix=>prefix+question)]){
   assert.equal(nativeDraftQuestionBinding(actual,invalid),null)
  }
  const rejected=recheckNativeDraftHistory(sessionId,actual,rawHistory(actual,[{coach:spoken},{client:answer,inputFinal:true},{inputRejected:true}]))
  assert.equal(rejected.rows.length,0)
  const exact=locale==='ru'?'Пример обычного распорядка':'An ordinary routine example'
  const later=recheckNativeDraftHistory(sessionId,actual,rawHistory(actual,[{coach:field.question},{client:exact},{coach:spoken},{client:answer}]))
  // The literal newer answer must remain reviewable; old exact wording is
  // not permission to hide a correction delivered with equivalent wording.
  assert.equal(later.rows[0].value,answer)
  assert.equal(later.fieldEvidence[field.id].sequence,4)
  assert.equal(later.fieldEvidence[field.id].binding,'wording_variant')
  const laterRejected=recheckNativeDraftHistory(sessionId,actual,rawHistory(actual,[{coach:field.question},{client:exact},{coach:spoken},{client:answer,inputFinal:true},{inputRejected:true}]))
  assert.deepEqual(laterRejected.rows,[],'rejected latest evidence cannot fall back to an obsolete automatically accepted answer')
  assert.ok(laterRejected.invalidatedFieldIds.includes(field.id))
 }
})
test('Express Relax reviewed feedback variants retain canonical answer validation and never alias consent or rating',()=>{
 for(const personaId of nativeMiniCoachIds)for(const [locale,question] of [['ru','Как вам это упражнение?'],['en','How did that exercise feel?']]){
  const actual=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{personaId,relaxPreferences:true,compactExpress:true})
  const field=actual.fields.find(f=>f.id==='practice_feedback')
  const answer=field.options[0].value
  const binding=nativeDraftQuestionBinding(actual,question)
  assert.equal(binding?.field.id,field.id)
  const checked=recheckNativeDraftHistory(sessionId,actual,rawHistory(actual,[{coach:question},{client:answer}]))
  assert.equal(checked.rows[0]?.fieldId,field.id)
  assert.equal(checked.fieldEvidence[field.id].binding,'wording_variant')
  assert.equal(nativeDraftQuestionBinding(actual,locale==='ru'?'Можно начать упражнение?':'May we start the exercise?'),null)
  assert.equal(nativeDraftQuestionBinding({...actual,fields:[{...field,kind:'rating'}]},question),null)
  assert.equal(nativeDraftQuestionBinding({...actual,fields:[{...field,id:'practice_permission'}]},question),null)
  assert.equal(nativeDraftReviewCandidate(actual,question,locale==='ru'?'Не знаю':'Not sure'),null)
 }
})

test('fresh raw review replaces stale live candidates while a pending recheck cannot roll back newer capture',()=>{
 const actual=nativeRehearsalProtocolSpec('clarity','clarity_day_1','en',{personaId:'mira'})
 const field=actual.fields.find(f=>f.id==='situation'),question='What part of this topic could we explore in more detail?'
 const first='An ordinary routine example',next='Everyday time management'
 const prefix=[{coach:field.question},{client:first}],events=[...prefix,{coach:question},{client:next}]
 const prior=recheckNativeDraftHistory(sessionId,actual,rawHistory(actual,prefix))
 const current=recheckNativeDraftHistory(sessionId,actual,rawHistory(actual,events))
 const base=createNativeRehearsalCapture(sessionId,actual).snapshot(),oldLive={...base,rows:prior.rows},newLive={...base,rows:current.rows}
 assert.equal(nativeDraftPresentation(oldLive,current,{eventCount:events.length}).rows[0].value,next)
 assert.equal(nativeDraftPresentation(newLive,prior,{eventCount:events.length}).rows[0].value,next,'the recheck microtask may still describe the previous raw revision')
 assert.equal(nativeDraftPresentation(oldLive,current).rows[0].value,next,'explicit stored-attempt review uses the complete provided history')
 const invalidEvents=[...events,{coach:question},{client:'An unfinished correction',inputIncomplete:true}]
 const invalid=recheckNativeDraftHistory(sessionId,actual,rawHistory(actual,invalidEvents))
 assert.deepEqual(nativeDraftPresentation(newLive,invalid,{eventCount:invalidEvents.length}).rows,[])
 assert.ok(invalid.invalidatedFieldIds.includes(field.id))
 assert.equal(nativeDraftPresentation(newLive,invalid,{eventCount:invalidEvents.length+1}).rows[0].value,next,'stale invalidation has no authority over newer live capture')
 const requested=recheckNativeDraftHistory(sessionId,actual,rawHistory(actual,[...prefix,{client:'Please return to situation'}]))
 assert.ok(requested.invalidatedFieldIds.includes(field.id),'explicit review preserves an unresolved correction instead of redisplaying an old candidate')
 assert.deepEqual(nativeDraftPresentation(oldLive,requested).rows,[])
})

test('cancelling an explicit field review restores its prior literal candidate and original source sequence',()=>{
 for(const [locale,cancels] of [['en',['Never mind','Cancel']],['ru',['Отмена','Продолжим']]]){
  const actual=nativeRehearsalProtocolSpec('clarity','clarity_day_1',locale,{personaId:'mira'})
  const field=actual.fields.find(row=>row.id==='situation'),otherField=actual.fields.find(row=>row.id==='feelings')
  const values=locale==='ru'?['Нейтральный распорядок в примере','Спокойное ощущение в нейтральном примере']:['A neutral routine in the example','A calm feeling in the neutral example']
  const original=[{coach:field.question},{client:values[0]},{coach:otherField.question},{client:values[1]}]
  const before=recheckNativeDraftHistory(sessionId,actual,rawHistory(actual,original))
  const request=locale==='ru'?'Вернёмся к ситуации':'Please return to situation'
  for(const cancel of cancels)for(const askedAgain of [false,true]){
   const reviewing=[...original,{client:request},...(askedAgain?[{coach:field.question}]:[])]
   const open=recheckNativeDraftHistory(sessionId,actual,rawHistory(actual,reviewing))
   assert.ok(open.invalidatedFieldIds.includes(field.id))
   const events=[...reviewing,{client:cancel}],checked=recheckNativeDraftHistory(sessionId,actual,rawHistory(actual,events))
   assert.deepEqual([...checked.rows].sort((a,b)=>a.fieldId.localeCompare(b.fieldId)),[...before.rows].sort((a,b)=>a.fieldId.localeCompare(b.fieldId)),cancel+' '+askedAgain)
   assert.deepEqual(checked.invalidatedFieldIds,[])
   assert.deepEqual(checked.fieldEvidence,before.fieldEvidence,'cancel restores the earlier provenance; it must not create a new answered source')
   assert.equal(checked.attempts.at(-1).state,'unresolved','cancellation is not a new informational answer')
   assert.equal(nativeDraftPresentation({...createNativeRehearsalCapture(sessionId,actual).snapshot(),rows:[]},checked).rows.find(row=>row.fieldId===field.id).value,values[0])
  }
 }
})

test('retargeting and cancelling explicit reviews cannot erase other existing draft fields',()=>{
 for(const locale of ['ru','en']){
  const actual=nativeRehearsalProtocolSpec('clarity','clarity_day_1',locale,{personaId:'mira'})
  const fields=['situation','feelings'].map(id=>actual.fields.find(row=>row.id===id))
  const values=locale==='ru'?['Нейтральный распорядок в примере','Спокойное ощущение в нейтральном примере']:['A neutral routine in the example','A calm feeling in the neutral example']
  const initial=fields.flatMap((field,index)=>[{coach:field.question},{client:values[index]}])
  const before=recheckNativeDraftHistory(sessionId,actual,rawHistory(actual,initial))
  const request=field=>(locale==='ru'?'Вернёмся к пункту ':'Please return to field ')+(actual.fields.indexOf(field)+1)
  const cancel=locale==='ru'?'Отмена':'Never mind'
  const events=[...initial,{client:request(fields[0])},{client:request(fields[1])},{client:cancel},
   {client:request(fields[0])},{client:cancel}]
  const checked=recheckNativeDraftHistory(sessionId,actual,rawHistory(actual,events))
  assert.deepEqual([...checked.rows].sort((a,b)=>a.fieldId.localeCompare(b.fieldId)),[...before.rows].sort((a,b)=>a.fieldId.localeCompare(b.fieldId)))
  assert.deepEqual(checked.fieldEvidence,before.fieldEvidence)
  assert.deepEqual(checked.invalidatedFieldIds,[])
 }
})

test('natural state words retain exact raw source and canonical reviewed candidate across current Express coaches',()=>{
 for(const personaId of nativeMiniCoachIds)for(const [locale,question,words,value] of [
  ['ru','Как ты себя сейчас чувствуешь?','сжато и тяжело','Напряжение'],
  ['en','How are you feeling at the moment?','tight and heavy','Tension']
 ]){
  const actual=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{personaId,relaxPreferences:true,compactExpress:true})
  const field=actual.fields.find(f=>f.id==='opening_preference')
  assert.ok(field?.options.some(option=>option.value===value),personaId+' '+locale)
  const checked=recheckNativeDraftHistory(sessionId,actual,rawHistory(actual,[{coach:question},{client:words,inputFinal:true},{client:words}]))
  const row=checked.rows.find(row=>row.fieldId===field.id)
  assert.equal(row?.value,value,personaId+' '+locale)
  assert.equal(checked.attempts[0].text,words)
  assert.equal(checked.attempts[0].settled,true)
  const shown=nativeDraftPresentation(createNativeRehearsalCapture(sessionId,actual).snapshot(),checked)
  assert.deepEqual(shown.draftRowEvidence.find(item=>item.fieldId===field.id),{fieldId:field.id,sequence:2,status:'candidate',value})
  const failed=recheckNativeDraftHistory(sessionId,actual,rawHistory(actual,[{coach:question},{client:words,inputFinal:true},{inputRejected:true}]))
  assert.ok(!failed.rows.some(row=>row.fieldId===field.id))
  assert.ok(!failed.attempts.some(attempt=>attempt.settled))
  assert.equal(nativeDraftReviewCandidate(actual,question,locale==='ru'?'не сжато и тяжело':'not tight and heavy'),null)
  assert.equal(nativeDraftReviewCandidate(actual,actual.fields.find(f=>f.id==='practice_permission').question,words),null)
 }
})
