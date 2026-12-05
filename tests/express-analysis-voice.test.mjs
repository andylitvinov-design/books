import test from 'node:test'
import assert from 'node:assert/strict'
import {newAnalysisProtocol,appendAnalysisTurn,analysisQuestionField,provisionalAnalysisAnswers,reviewAnalysisProtocol,analysisJournalDraft,readAnalysisJournal,analysisVoiceInstruction} from '../lib/coaching/express-analysis-voice.mjs'
import {createAnalysisRecorder,findAnalysisDraft,findLatestAnalysisProtocol,readReviewedAnalysisForHandoff} from '../lib/coaching/express-analysis-recording.mjs'
import {EXPRESS_ANALYSIS_COPY} from '../lib/coaching/express-analysis-intake.mjs'
const id='11111111-1111-4111-8111-111111111111'
const base=()=>newAnalysisProtocol({id,personaId:'merlin',locale:'ru'})
const turn=(id,text,field=null)=>({id,role:'client',text,field,final:true})
const day={timezone:'America/Toronto',localDay:'2026-12-05'}
test('all completed actual turns remain, ambiguous fields stay unassigned, no interim or invented completion',()=>{
 let p=base()
 assert.equal(analysisQuestionField(EXPRESS_ANALYSIS_COPY.ru.questions[0],'ru'),'request')
 assert.equal(analysisQuestionField('unrelated','ru'),null)
 assert.throws(()=>appendAnalysisTurn(p,{...turn('x','нет'),final:false}))
 p=appendAnalysisTurn(p,turn('1','Хочу разобраться','request'))
 p=appendAnalysisTurn(p,turn('2','Ещё важная деталь'))
 p=appendAnalysisTurn(p,turn('3','Другой результат','idealOutcome'))
 assert.equal(p.turns.length,3)
 assert.equal(appendAnalysisTurn(p,turn('2','Ещё важная деталь')).turns.length,3)
 assert.throws(()=>appendAnalysisTurn(p,turn('2','изменено')))
 assert.deepEqual(provisionalAnalysisAnswers(p),{request:'Хочу разобраться',idealOutcome:'Другой результат'})
 assert.throws(()=>reviewAnalysisProtocol(p,{request:'x'},true))
 const reviewed=reviewAnalysisProtocol(p,{request:'x',idealOutcome:'y',priorityQuestion:'z'},true)
 assert.equal(reviewed.turns.length,3)
 assert.equal(reviewed.status,'reviewed')
 assert.throws(()=>appendAnalysisTurn(reviewed,turn('4','x')))
 const row=analysisJournalDraft(reviewed,{...day,revision:1})
 assert.equal(readAnalysisJournal(row,{personaId:'merlin',locale:'ru'}).protocol.status,'reviewed')
 assert.equal(readAnalysisJournal(row,{personaId:'mira'}),null)
 assert.equal(readAnalysisJournal({...row,locale:'en'}),null)
 assert.ok(analysisVoiceInstruction('merlin','ru',p).includes('NOT a diagnosis'))
})
test('serialized save, readback, retry and recovery preserve every reply and original identity',async()=>{
 let saved=null,fail=true,attempts=0
 const recorder=createAnalysisRecorder({protocol:base(),...day,save:async draft=>{
  attempts++
  if(fail){fail=false;throw Error('offline')}
  saved={...draft,revision:draft.revision+1};return saved
 }})
 recorder.append(turn('1','первый','request'))
 await assert.rejects(recorder.flush())
 recorder.append(turn('2','второй'))
 await recorder.flush()
 assert.equal(attempts,3)
 assert.equal(recorder.state().saved,true)
 assert.equal(saved.revision,2)
 assert.equal(readAnalysisJournal(saved).protocol.turns.length,2)
 const found=await findAnalysisDraft({fetcher:async()=>({entries:[saved],nextCursor:null}),accountId:'owner',personaId:'merlin',locale:'ru'})
 assert.equal(found.protocol.id,id)
 assert.equal(found.revision,2)
})

import {createAnalysisJournalSaver,recoverAnalysisJournalOutbox} from '../lib/coaching/express-analysis-outbox.mjs'
test('private intake stages cumulative revisions before network ACK, resumes same scope, and preserves unassigned turns',async()=>{
 const ops=new Map(),remote=new Map(),receipts=new Map()
 let counter=0,unblock,blocked=true
 const wait=new Promise(resolve=>{unblock=resolve})
 const outbox={
  async stage(scope,draft){
   const recordKey=JSON.stringify([scope,draft.id,draft.revision]),old=ops.get(recordKey)
   if(old){assert.deepEqual(old.draft,draft);return old}
   const op={scope,recordKey,operationId:'aaaaaaaa-aaaa-4aaa-8aaa-'+String(++counter).padStart(12,'0'),draft:structuredClone(draft)}
   ops.set(recordKey,op);return op
  },
  async list(scope){return [...ops.values()].filter(op=>op.scope===scope)},
  async remove(scope,op){assert.equal(op.scope,scope);assert.equal(ops.get(op.recordKey)?.operationId,op.operationId);ops.delete(op.recordKey)}
 }
 const fetcher=async(path,body,method,{accountId})=>{
  assert.equal(accountId,'owner')
  if(method==='GET')return {entry:remote.get(id)}
  if(blocked){await wait;throw Error('lost connection')}
  const previous=receipts.get(body.operationId)
  if(previous){assert.deepEqual(previous.body,body);return {saved:true,entry:previous.entry}}
  assert.equal(body.revision,remote.get(id)?.revision??0)
  const entry={...body,revision:body.revision+1};delete entry.operationId
  receipts.set(body.operationId,{body,entry});remote.set(id,entry)
  return {saved:true,entry}
 }
 const saver=createAnalysisJournalSaver(fetcher,'owner','merlin','ru',{outbox})
 const recorder=createAnalysisRecorder({protocol:base(),...day,stage:saver.stage,save:saver.save})
 recorder.append(turn('1','первый','request'));const pending=recorder.flush()
 recorder.append(turn('2','второй'));void recorder.flush().catch(()=>{})
 recorder.append(turn('3','третий'));void recorder.flush().catch(()=>{})
 // Await independent local staging without resolving the network.
 for(let i=0;i<30&&ops.size<3;i++)await new Promise(resolve=>setImmediate(resolve))
 assert.equal(ops.size,3);assert.equal(recorder.state().saved,false)
 assert.deepEqual([...ops.values()].map(op=>op.draft.revision),[0,1,2])
 assert.equal(readAnalysisJournal({...Array.from(ops.values()).at(-1).draft,revision:3}).protocol.turns.length,3)
 unblock();await assert.rejects(pending,/lost connection/);blocked=false
 assert.equal(await recoverAnalysisJournalOutbox({fetcher,accountId:'other-owner',personaId:'merlin',locale:'ru',outbox}),0)
 assert.equal(await recoverAnalysisJournalOutbox({fetcher,accountId:'owner',personaId:'mira',locale:'ru',outbox}),0)
 assert.equal(await recoverAnalysisJournalOutbox({fetcher,accountId:'owner',personaId:'merlin',locale:'en',outbox}),0)
 assert.equal(await recoverAnalysisJournalOutbox({fetcher,accountId:'owner',personaId:'merlin',locale:'ru',outbox}),3)
 assert.equal(ops.size,0)
 const final=readAnalysisJournal(remote.get(id),{personaId:'merlin',locale:'ru'})
 assert.equal(final.revision,3);assert.equal(final.protocol.turns.length,3);assert.equal(final.protocol.turns[1].field,null)
 assert.equal((await findAnalysisDraft({fetcher:async()=>({entries:[remote.get(id)],nextCursor:null}),accountId:'owner',personaId:'merlin',locale:'ru'})).protocol.id,id)
})

import {assertAnalysisJournalWrite} from '../lib/coaching/express-analysis-journal-guard.mjs'
import {isAnalysisJournalSource} from '../lib/coaching/express-analysis-journal-identity.mjs'
import {isPrivateProgressSource} from '../lib/app/personal-progress-events.mjs'
test('private analysis archive cannot be treated as generic coach context or rewritten; exact attempt lookup fails closed',async()=>{
 const first=analysisJournalDraft(base(),{...day,revision:0})
 assert.doesNotThrow(()=>assertAnalysisJournalWrite(null,first))
 assert.equal(isPrivateProgressSource(first),true)
 assert.equal(isPrivateProgressSource({...first,tags:[]}),true)
 assert.equal(isPrivateProgressSource({...first,text:'broken'}),true)
 assert.equal(isAnalysisJournalSource({text:'ordinary',tags:[]}),false)
 const saved={...first,revision:1}
 const next=analysisJournalDraft(appendAnalysisTurn(base(),turn('1','личная реплика','request')),{...day,revision:1})
 assert.doesNotThrow(()=>assertAnalysisJournalWrite(saved,next))
 const nextSaved={...next,revision:2}
 assert.throws(()=>assertAnalysisJournalWrite(nextSaved,{...first,revision:2}),/ANALYSIS_JOURNAL_SCOPE_INVALID/)
 assert.throws(()=>assertAnalysisJournalWrite(nextSaved,{...next,text:'corrupted',revision:2}),/ANALYSIS_JOURNAL_SCOPE_INVALID/)
 assert.throws(()=>assertAnalysisJournalWrite(null,{...next,tags:[]}),/ANALYSIS_JOURNAL_SCOPE_INVALID/)
 const reviewed=analysisJournalDraft(reviewAnalysisProtocol(readAnalysisJournal(nextSaved).protocol,{request:'x',idealOutcome:'y',priorityQuestion:'z'},true),{...day,revision:2})
 assert.doesNotThrow(()=>assertAnalysisJournalWrite(nextSaved,reviewed))
 assert.throws(()=>assertAnalysisJournalWrite({...reviewed,revision:3},{...reviewed,revision:3}),/ANALYSIS_JOURNAL_SCOPE_INVALID/)
 const fetcher=async(path,body,method,{accountId})=>{assert.equal(accountId,'owner');assert.equal(path,'daybook-journal?id='+id);return {entry:nextSaved}}
 const found=await findAnalysisDraft({fetcher,accountId:'owner',personaId:'merlin',locale:'ru',attemptId:id})
 assert.equal(found.protocol.id,id)
 await assert.rejects(findAnalysisDraft({fetcher,accountId:'owner',personaId:'mira',locale:'ru',attemptId:id}),/ANALYSIS_RESUME_UNAVAILABLE/)
 await assert.rejects(findAnalysisDraft({fetcher:async()=>({entry:{...reviewed,revision:3}}),accountId:'owner',personaId:'merlin',locale:'ru',attemptId:id}),/ANALYSIS_RESUME_UNAVAILABLE/)
})

test('reviewed analysis reopens exact attempt without new speech; enquiry handoff rechecks owner and revision',async()=>{
 const protocol=reviewAnalysisProtocol(appendAnalysisTurn(base(),turn('1','Запрос','request')),{request:'Запрос',idealOutcome:'Цель',priorityQuestion:'Вопрос'},true)
 const saved=analysisJournalDraft(protocol,{...day,revision:2})
 const olderId='33333333-3333-4333-8333-333333333333'
 const old=analysisJournalDraft(newAnalysisProtocol({id:olderId,personaId:'merlin',locale:'ru'}),{...day,revision:1})
 const other=analysisJournalDraft(newAnalysisProtocol({id:'44444444-4444-4444-8444-444444444444',personaId:'mira',locale:'ru'}),{...day,revision:3})
 const scope={accountId:'owner',personaId:'merlin',locale:'ru'}
 const fetcher=async(path,body,method,opts)=>{
  assert.equal(opts.accountId,'owner');assert.equal(method,'GET');assert.equal(body,undefined)
  if(path.startsWith('daybook-journal?id=')){assert.equal(path,'daybook-journal?id='+id);return {entry:saved}}
  return {entries:[other,saved,old],nextCursor:null}
 }
 assert.equal((await findLatestAnalysisProtocol({fetcher,...scope})).protocol.status,'reviewed')
 assert.equal((await findLatestAnalysisProtocol({fetcher,...scope,attemptId:id})).protocol.id,id)
 assert.equal((await findAnalysisDraft({fetcher,...scope})).protocol.id,olderId)
 await assert.rejects(findAnalysisDraft({fetcher,...scope,attemptId:id}),/ANALYSIS_RESUME_UNAVAILABLE/)
 await assert.rejects(findLatestAnalysisProtocol({fetcher,...scope,locale:'en',attemptId:id}),/ANALYSIS_RESUME_UNAVAILABLE/)
 assert.deepEqual(await readReviewedAnalysisForHandoff({fetcher,accountId:'owner',protocol,revision:2}),protocol.answers)
 await assert.rejects(readReviewedAnalysisForHandoff({fetcher,accountId:'owner',protocol,revision:1}),/ANALYSIS_HANDOFF_CHANGED/)
 await assert.rejects(readReviewedAnalysisForHandoff({fetcher:async()=>({entry:other}),accountId:'owner',protocol,revision:2}),/ANALYSIS_HANDOFF_CHANGED/)
 await assert.rejects(readReviewedAnalysisForHandoff({fetcher:async()=>{throw Error('ACCOUNT_CHANGED')},accountId:'owner',protocol,revision:2}),/ACCOUNT_CHANGED/)
 await assert.rejects(readReviewedAnalysisForHandoff({fetcher,accountId:'owner',protocol:base(),revision:2}),/ANALYSIS_HANDOFF_UNAVAILABLE/)
})

import {analysisAnswerField} from '../lib/coaching/express-analysis-voice.mjs'
import {EXPRESS_ANALYSIS_OPTIONAL_QUESTIONS,EXPRESS_ANALYSIS_REVIEW_FIELDS} from '../lib/coaching/express-analysis-intake.mjs'
import {formatAnalysisSubmission,normalizeAnalysisSubmission,analysisOperationId} from '../lib/coaching/express-analysis-submission.mjs'
test('optional original form questions remain optional and short acknowledgements never fill diagnostic fields',()=>{
 for(const locale of ['ru','en','es']){
  for(const [field,q] of Object.entries(EXPRESS_ANALYSIS_OPTIONAL_QUESTIONS[locale])){
   assert.equal(analysisQuestionField(q,locale),field)
   assert.ok(EXPRESS_ANALYSIS_REVIEW_FIELDS.includes(field))
  }
 }
 assert.equal(analysisAnswerField('да','request','ru'),null)
 assert.equal(analysisAnswerField('I agree','request','en'),null)
 assert.equal(analysisAnswerField('no sé','request','es'),null)
 assert.equal(analysisAnswerField('Я хочу сменить работу','request','ru'),'request')
})
test('reviewed submission uses exact immutable journal revision and excludes private dialogue unless explicitly shared',()=>{
 const p=reviewAnalysisProtocol(appendAnalysisTurn(base(),turn('1','unassigned-private-marker')), {request:'x',idealOutcome:'y',priorityQuestion:'z',resources:'r'},true)
 const record={protocol:p,revision:3,...day}
 const input={attemptId:id,revision:3,shareConfirmed:true,includeTranscript:false,name:'Test',city:''}
 const without=formatAnalysisSubmission(record,input)
 assert.ok(without.description.includes('Подтверждённые ответы'))
 assert.ok(without.description.includes('На какие свои сильные стороны'))
 assert.ok(!without.description.includes('unassigned-private-marker'))
 assert.ok(formatAnalysisSubmission(record,{...input,includeTranscript:true}).description.includes('unassigned-private-marker'))
 assert.throws(()=>formatAnalysisSubmission(record,{...input,revision:4}))
 assert.throws(()=>formatAnalysisSubmission(record,{...input,shareConfirmed:false}))
 assert.throws(()=>normalizeAnalysisSubmission({...input,accountId:'someone else'}))
 const op=analysisOperationId('a'.repeat(64));assert.match(op,/^[a-f0-9-]{36}$/);assert.equal(op,analysisOperationId('a'.repeat(64)))
})


import {findAnalysisIntake} from '../lib/coaching/express-analysis-recording.mjs'
import {safePageAuthReturnPath} from '../lib/app/page-auth-continuation.mjs'
test('fresh analysis skips submitted attempts, exact archive still opens reviewed protocol',async()=>{
 const submitted=reviewAnalysisProtocol(appendAnalysisTurn(base(),turn('1','Запрос','request')),{request:'Запрос',idealOutcome:'Цель',priorityQuestion:'Вопрос'},true)
 const saved=analysisJournalDraft(submitted,{...day,revision:2})
 const draftId='77777777-7777-4777-8777-777777777777'
 const draft=analysisJournalDraft(newAnalysisProtocol({id:draftId,personaId:'merlin',locale:'ru'}),{...day,revision:1})
 const scope={accountId:'owner',personaId:'merlin',locale:'ru'}
 const fetcher=async(path,body,method,opts)=>{
  assert.equal(opts.accountId,'owner');assert.equal(method,'GET')
  if(path.startsWith('daybook-journal?id='))return {entry:saved}
  if(path.startsWith('my-coach/express-analysis-submission?'))return {schema:'HH_ANALYSIS_SUBMISSION_V1',receipt:{saved:true,referenceCode:'HH-ABCDEF123456'}}
  return {entries:[saved,draft],nextCursor:null}
 }
 assert.equal((await findAnalysisIntake({fetcher,...scope})).protocol.id,draftId)
 assert.equal((await findAnalysisIntake({fetcher,...scope,attemptId:id})).protocol.id,id)
 const unsent=async(path,...rest)=>path.startsWith('my-coach/express-analysis-submission?')?{schema:'HH_ANALYSIS_SUBMISSION_V1',receipt:null}:fetcher(path,...rest)
 assert.equal((await findAnalysisIntake({fetcher:unsent,...scope})).protocol.id,id)
})
test('private Google return permits only exact coach and optional attempt, never client data',()=>{
 const path='/ru/coaching/intake?express=1&coach=merlin&attempt='+id
 assert.equal(safePageAuthReturnPath(path,'my-coach-action','ru'),true)
 for(const bad of [path+'&name=Private',path+'&coach=mira',path.replace('merlin','unknown'),path.replace('express=1','express=0'),path.replace('/ru/','/en/'),path.replace(id,'bad')])assert.equal(safePageAuthReturnPath(bad,'my-coach-action','ru'),false)
})

import {claimAnalysisVoiceClock,activateAnalysisVoiceClock,settleAnalysisVoiceClock,analysisVoiceBudgetView,normalizeAnalysisVoiceClock} from '../lib/coaching/express-analysis-voice-clock.mjs'
test('private analysis budget survives disconnect, resume, duplicate tabs and lost close evidence',()=>{
 const a='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',b='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',start=1000000
 let clock=claimAnalysisVoiceClock(undefined,a,start)
 assert.equal(analysisVoiceBudgetView(clock,start).remainingMs,360000)
 assert.throws(()=>claimAnalysisVoiceClock(clock,b,start+1),/ANALYSIS_VOICE_BUSY/)
 clock=activateAnalysisVoiceClock(clock,a,start+1000,start+900000)
 assert.equal(clock.lease.deadlineAt,start+361000)
 assert.throws(()=>claimAnalysisVoiceClock(clock,b,start+2000),/ANALYSIS_VOICE_BUSY/)
 clock=settleAnalysisVoiceClock(clock,a,start+121000)
 assert.equal(clock.usedMs,120000)
 clock=claimAnalysisVoiceClock(clock,b,start+130000)
 assert.deepEqual(settleAnalysisVoiceClock(clock,a,start+130001),clock)
 clock=activateAnalysisVoiceClock(clock,b,start+131000,start+900000)
 assert.equal(clock.lease.deadlineAt,start+371000)
 assert.equal(analysisVoiceBudgetView(clock,start+371000).remainingMs,0)
 assert.throws(()=>claimAnalysisVoiceClock(clock,a,start+386000),/ANALYSIS_VOICE_TIME_LIMIT/)
 clock=settleAnalysisVoiceClock(clock,b,start+400000)
 assert.equal(clock.usedMs,360000)
 assert.equal(clock.lease,null)
 assert.throws(()=>claimAnalysisVoiceClock(clock,a,start+401000),/ANALYSIS_VOICE_TIME_LIMIT/)
 const setup=claimAnalysisVoiceClock(null,a,start)
 assert.throws(()=>activateAnalysisVoiceClock(setup,a,start+20000,start+900000),/ANALYSIS_VOICE_CLOCK_INVALID/)
 const retry=claimAnalysisVoiceClock(setup,b,start+20000)
 assert.equal(retry.usedMs,0)
 assert.deepEqual(settleAnalysisVoiceClock(retry,a,start+20001),retry)
 const shortened=activateAnalysisVoiceClock(retry,b,start+21000,start+31000)
 assert.equal(shortened.lease.deadlineAt,start+31000)
 assert.equal(settleAnalysisVoiceClock(shortened,b,start+22000).usedMs,1000)
 assert.equal(settleAnalysisVoiceClock(shortened,b,start+20000).usedMs,10000)
 assert.throws(()=>normalizeAnalysisVoiceClock({version:1,usedMs:-1,lease:null}),/ANALYSIS_VOICE_CLOCK_INVALID/)
})


test('saved private protocol exposes only the validated cumulative time projection',()=>{
 const p=appendAnalysisTurn(base(),turn('1','Запрос','request'))
 const entry=analysisJournalDraft(p,{...day,revision:1})
 const budget={usedMs:120000,remainingMs:240000,busy:false}
 const read=readAnalysisJournal({...entry,analysisVoiceBudget:budget})
 assert.deepEqual(read.voiceBudget,budget)
 assert.equal(readAnalysisJournal({...entry,analysisVoiceBudget:{...budget,remainingMs:360000}}).voiceBudget,undefined)
 assert.equal(readAnalysisJournal({...entry,analysisVoiceBudget:{...budget,busy:'false'}}).voiceBudget,undefined)
 assert.deepEqual(readAnalysisJournal({...entry,analysisVoiceBudget:{...budget,leaseId:id}}).voiceBudget,budget)
 assert.equal(readAnalysisJournal({...entry,analysisVoiceBudget:{usedMs:360000,remainingMs:0,busy:false}}).voiceBudget.remainingMs,0)
 assert.equal(analysisJournalDraft(p,{...day,revision:1}).analysisVoiceBudget,undefined)
})
