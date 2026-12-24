import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {newAnalysisProtocol,appendAnalysisTurn,analysisQuestionField,provisionalAnalysisAnswers,reviewAnalysisProtocol,analysisJournalDraft,readAnalysisJournal,analysisVoiceInstruction} from '../lib/coaching/express-analysis-voice.mjs'
import {createAnalysisRecorder,findAnalysisDraft,findLatestAnalysisProtocol,readReviewedAnalysisForHandoff} from '../lib/coaching/express-analysis-recording.mjs'
import {EXPRESS_ANALYSIS_COPY} from '../lib/coaching/express-analysis-intake.mjs'
import {authoredExpressAnalysisTemplate,validateExpressAnalysisTemplate,editExpressAnalysisPrompt,expressAnalysisPromptPin,assertExpressAnalysisPromptPin,stageExpressAnalysisTemplate} from '../lib/coaching/express-analysis-session-template.mjs'
import {inspectCoachLivePrompt,COACH_LIVE_PROMPT_SECTIONS,coachLiveSessionLanguageInstruction} from '../lib/coaching/coach-live-prompt.mjs'
import {lockedCoachSessionVoice,coachLiveVocalDelivery} from '../lib/coaching/gemini-voice-catalog.mjs'
import {coachLiveVoiceProfile,normalizeStoredCoachLiveVoice} from '../lib/coaching/coach-live-voice-profiles.mjs'
import {defaultCoachSpeechStyle} from '../lib/coaching/coach-speech-style.mjs'
const template=authoredExpressAnalysisTemplate()
const id='11111111-1111-4111-8111-111111111111'
const base=()=>newAnalysisProtocol({id,personaId:'merlin',locale:'ru'})
const turn=(id,text,field=null)=>({id,role:'client',text,field,final:true})
const day={timezone:'America/Toronto',localDay:'2026-12-05'}
test('analysis uses the shared approved live delivery and one speech style without changing identity or leaking private answers',()=>{
 for(const locale of ['ru','en'])for(const personaId of PUBLIC_COACH_PERSONA_IDS){
  const voiceName=lockedCoachSessionVoice(personaId,locale),profile=coachLiveVoiceProfile(personaId,locale)
  const stored=normalizeStoredCoachLiveVoice({voice_profile_key:profile.profileKey,provider_voice_ref:voiceName,editorial_status:'approved',profile,speech_style:defaultCoachSpeechStyle(personaId,locale)},personaId,locale)
  const protocol=appendAnalysisTurn(newAnalysisProtocol({id,personaId,locale}),turn('private','PRIVATE_ANSWER_NOT_FOR_SETUP','request'))
  const prompt=analysisVoiceInstruction(personaId,locale,protocol,template,'SELECTED_SKILLS',stored)
  assert.equal(inspectCoachLivePrompt(prompt).sectionCount,9)
  assert.ok(prompt.includes(coachLiveSessionLanguageInstruction(locale)))
  assert.equal(prompt.split('SESSION LANGUAGE LOCK: ').length,2)
  assert.ok(prompt.includes(coachLiveVocalDelivery(personaId,locale,voiceName,'coaching',stored)))
  assert.match(prompt,new RegExp('VOICE DELIVERY PROFILE[^\\n]+ '+profile.profileKey))
  assert.equal(prompt.split('SPEECH STYLE hh-coach-speech-style-v1 / ').length,2)
  assert.match(prompt,/No meditation, anti-stress preamble/)
  assert.doesNotMatch(prompt,/PRIVATE_ANSWER_NOT_FOR_SETUP/)
  const wrong={...stored,profile:{...profile,voiceName:'wrong-voice'},speechStyle:{unsafe:'UNTRUSTED_STYLE'}}
  assert.equal(analysisVoiceInstruction(personaId,locale,protocol,template,'SELECTED_SKILLS',wrong),analysisVoiceInstruction(personaId,locale,protocol,template,'SELECTED_SKILLS'))
 }
 const es=analysisVoiceInstruction('mira','es',newAnalysisProtocol({id,personaId:'mira',locale:'es'}),template)
 assert.equal(lockedCoachSessionVoice('mira','es'),null)
 assert.ok(es.includes(coachLiveSessionLanguageInstruction('es')))
 assert.doesNotMatch(es,/VOICE DELIVERY PROFILE|SPEECH STYLE hh-coach-speech-style-v1/)
})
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
 assert.ok(analysisVoiceInstruction('merlin','ru',p,template).includes('NOT a diagnosis'))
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
 assert.equal(normalizeAnalysisSubmission(input).channel,'telegram')
 assert.equal(normalizeAnalysisSubmission({...input,channel:'whatsapp'}).channel,'whatsapp')
 assert.throws(()=>normalizeAnalysisSubmission({...input,channel:'email'}))
 assert.throws(()=>normalizeAnalysisSubmission({...input,channel:null}))
 assert.throws(()=>normalizeAnalysisSubmission({...input,channel:'whatsapp',threadId:id}))
 assert.equal(formatAnalysisSubmission(record,{...input,channel:'whatsapp'}).description,without.description)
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
test('elapsed time never caps the analysis; a connection lease still prevents duplicate tabs',()=>{
 const a='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',b='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',start=1000000
 let clock=claimAnalysisVoiceClock(undefined,a,start)
 assert.equal(analysisVoiceBudgetView(clock,start).remainingMs,null)
 assert.throws(()=>claimAnalysisVoiceClock(clock,b,start+1),/ANALYSIS_VOICE_BUSY/)
 clock=activateAnalysisVoiceClock(clock,a,start+1000,start+900000)
 assert.equal(clock.lease.deadlineAt,start+721000)
 assert.throws(()=>claimAnalysisVoiceClock(clock,b,start+2000),/ANALYSIS_VOICE_BUSY/)
 clock=settleAnalysisVoiceClock(clock,a,start+401000)
 assert.equal(clock.usedMs,400000)
 clock=claimAnalysisVoiceClock(clock,b,start+410000)
 clock=activateAnalysisVoiceClock(clock,b,start+411000,start+1300000)
 assert.equal(clock.lease.deadlineAt,start+1131000)
 assert.deepEqual(settleAnalysisVoiceClock(clock,a,start+412000),clock)
 clock=settleAnalysisVoiceClock(clock,b,start+1200000)
 assert.equal(clock.usedMs,1120000)
 assert.equal(clock.lease,null)
 assert.ok(claimAnalysisVoiceClock(clock,a,start+1200001).lease)
 assert.throws(()=>normalizeAnalysisVoiceClock({version:1,usedMs:-1,lease:null}),/ANALYSIS_VOICE_CLOCK_INVALID/)
 assert.match(analysisVoiceInstruction('merlin','ru',base(),template),/timer is informational only/)
 assert.doesNotMatch(analysisVoiceInstruction('merlin','ru',base(),template),/Target windows|Advisory budget|time permits/)
})
test('private journal elapsed projection accepts time beyond six minutes and no total remaining cap',()=>{
 const p=appendAnalysisTurn(base(),turn('1','Запрос','request'))
 const entry=analysisJournalDraft(p,{...day,revision:1})
 const budget={usedMs:840000,remainingMs:null,busy:false}
 assert.deepEqual(readAnalysisJournal({...entry,analysisVoiceBudget:budget}).voiceBudget,budget)
 assert.equal(readAnalysisJournal({...entry,analysisVoiceBudget:{...budget,remainingMs:720001}}).voiceBudget,undefined)
 assert.equal(readAnalysisJournal({...entry,analysisVoiceBudget:{...budget,busy:'false'}}).voiceBudget,undefined)
 assert.deepEqual(readAnalysisJournal({...entry,analysisVoiceBudget:{...budget,leaseId:id}}).voiceBudget,budget)
 assert.equal(analysisJournalDraft(p,{...day,revision:1}).analysisVoiceBudget,undefined)
})

import {geminiCoachLiveConfig,createGeminiCoachEphemeralToken} from '../lib/coaching/gemini-live-provider.mjs'
test('private Gemini Live accepts the exact production Paid key name and current AQ credentials without enabling any gate',async()=>{
 const credential='AQ.'+'p'.repeat(50),old='AIza'+'q'.repeat(35),free='AQ.'+'f'.repeat(50)
 const flags={HH_MY_COACH_GEMINI_LIVE_ENABLED:'true',HH_MY_COACH_GEMINI_PAID_PRIVACY_APPROVED:'true',HH_MY_COACH_GEMINI_SPEND_APPROVED:'true',HH_MY_COACH_GEMINI_DIRECTOR_BRIDGE_VERIFIED:'true'}
 const env={...flags,HH_GEMINI_API_KEY_Paid:credential,HH_GEMINI_FREE_API_KEY:free}
 const config=geminiCoachLiveConfig(env)
 assert.equal(config.apiKey,credential)
 assert.equal(config.provider,'gemini_live')
 assert.equal(config.model,'gemini-3.8-live')
 for(const flag of Object.keys(flags))assert.equal(geminiCoachLiveConfig({...env,[flag]:'false'}),null)
 assert.equal(geminiCoachLiveConfig({HH_GEMINI_API_KEY_Paid:credential}),null)
 assert.equal(geminiCoachLiveConfig({...flags,HH_GEMINI_API_KEY_paid:credential}),null,'environment names are case sensitive')
 assert.equal(geminiCoachLiveConfig({...env,HH_GEMINI_FREE_API_KEY:credential}),null)
 assert.equal(geminiCoachLiveConfig({...flags,HH_GEMINI_FREE_API_KEY:free}),null)
 for(const name of ['HH_GEMINI_API_KEY','HH_GEMINI_PAID_API_KEY']){
  assert.equal(geminiCoachLiveConfig({...flags,[name]:old})?.apiKey,old)
  assert.equal(geminiCoachLiveConfig({...env,[name]:credential})?.apiKey,credential)
  assert.equal(geminiCoachLiveConfig({...env,[name]:old}),null)
 }
 for(const bad of ['AQ.'+'p'.repeat(49),'AQ.'+'p'.repeat(51),' '+credential,credential+'\n','bad'])assert.equal(geminiCoachLiveConfig({...env,HH_GEMINI_API_KEY_Paid:bad}),null)
 let called=0
 const token=await createGeminiCoachEphemeralToken(config,{now:1796430000000,fetcher:async(url,request)=>{
  called++
  assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/auth_tokens')
  assert.equal(request.headers['x-goog-api-key'],credential)
  assert.equal(request.headers.Authorization,undefined)
  return {ok:true,json:async()=>({name:'auth_tokens/synthetic-test'})}
 }})
 assert.equal(called,1)
 assert.equal(token.model,config.model)
})

import {geminiCoachExpressAnalysisConfig} from '../lib/coaching/gemini-live-provider.mjs'
test('paid analysis and general paid Live are independently enabled, preserving common approval gates',()=>{
 const key='AQ.'+'p'.repeat(50)
 const common={HH_GEMINI_API_KEY_Paid:key,HH_MY_COACH_GEMINI_PAID_PRIVACY_APPROVED:'true',HH_MY_COACH_GEMINI_SPEND_APPROVED:'true',HH_MY_COACH_GEMINI_DIRECTOR_BRIDGE_VERIFIED:'true'}
 const onlyAnalysis={...common,HH_MY_COACH_EXPRESS_ANALYSIS_LIVE_ENABLED:'true'}
 assert.equal(geminiCoachExpressAnalysisConfig(onlyAnalysis)?.apiKey,key)
 assert.equal(geminiCoachLiveConfig(onlyAnalysis),null)
 assert.equal(geminiCoachExpressAnalysisConfig({...common,HH_MY_COACH_GEMINI_LIVE_ENABLED:'true'}),null)
 for(const gate of ['HH_MY_COACH_EXPRESS_ANALYSIS_LIVE_ENABLED','HH_MY_COACH_GEMINI_PAID_PRIVACY_APPROVED','HH_MY_COACH_GEMINI_SPEND_APPROVED','HH_MY_COACH_GEMINI_DIRECTOR_BRIDGE_VERIFIED'])assert.equal(geminiCoachExpressAnalysisConfig({...onlyAnalysis,[gate]:'false'}),null)
 assert.equal(geminiCoachExpressAnalysisConfig({...onlyAnalysis,HH_GEMINI_FREE_API_KEY:key}),null)
})


test('Express Analysis retains repair turns without filling required fields and refuses false review',async()=>{
 const {analysisReviewProblems,analysisProtocolFields}=await import('../lib/coaching/express-analysis-voice.mjs')
 const p=newAnalysisProtocol({id,personaId:'merlin',locale:'ru'})
 for(const value of ['да','не знаю','повторите вопрос','эм','нормально','...','не хочу отвечать'])
  assert.equal(analysisAnswerField(value,'request','ru'),null)
 assert.equal(analysisAnswerField('Нет','attempts','ru'),'attempts')
 assert.equal(analysisAnswerField('Как мне найти подходящую работу?','priorityQuestion','ru'),'priorityQuestion')
 const collected=appendAnalysisTurn(p,{id:'turn-1',role:'client',field:'request',text:'Хочу сменить работу',final:true})
 const states=analysisProtocolFields(collected)
 assert.equal(states.find(x=>x.id==='request').status,'collected')
 assert.equal(states.find(x=>x.id==='idealOutcome').status,'missing')
 assert.throws(()=>reviewAnalysisProtocol(collected,{request:'да',idealOutcome:'Хочу новую работу',priorityQuestion:'Как выбрать направление?'},true),/CLARIFICATION/)
 assert.equal(analysisReviewProblems({request:'Хочу сменить работу',idealOutcome:'Новая работа',priorityQuestion:'Как выбрать направление?'},'ru').length,0)
})


test('server journal and submission reject a structurally valid but unchecked acknowledgement',async()=>{
 const draft=newAnalysisProtocol({id,personaId:'merlin',locale:'ru'})
 const previous=analysisJournalDraft(draft,{...day,revision:1})
 const bad={...draft,status:'reviewed',answers:{request:'да',idealOutcome:'Найти работу',priorityQuestion:'Как выбрать направление?'}}
 // A crafted client can bypass the browser reducer; the server must still fail.
 const forged=analysisJournalDraft(bad,{...day,revision:1})
 assert.throws(()=>assertAnalysisJournalWrite(previous,forged),/ANALYSIS_JOURNAL_SCOPE_INVALID/)
 assert.throws(()=>formatAnalysisSubmission({protocol:bad,revision:2,localDay:day.localDay},{attemptId:id,revision:2,shareConfirmed:true,includeTranscript:false,name:'',city:''}),/ANALYSIS_SUBMISSION_INVALID/)
 const good=reviewAnalysisProtocol(draft,{request:'Хочу сменить работу',idealOutcome:'Найти работу',priorityQuestion:'Как выбрать направление?'},true)
 assert.doesNotThrow(()=>assertAnalysisJournalWrite(previous,analysisJournalDraft(good,{...day,revision:1})))
})

test('living Express Analysis covers all original intake fields without forcing a questionnaire',async()=>{
 const {EXPRESS_ANALYSIS_QUESTION_VARIANTS,EXPRESS_ANALYSIS_FIELDS,EXPRESS_ANALYSIS_LEGACY_ATTEMPTS}=await import('../lib/coaching/express-analysis-intake.mjs')
 const {COACHING_FIELDS}=await import('../lib/coaching/intake-model.js')
 assert.deepEqual([...EXPRESS_ANALYSIS_REVIEW_FIELDS].sort(),COACHING_FIELDS.map(f=>f.id).sort())
 for(const locale of ['ru','en','es']){
  const copy=EXPRESS_ANALYSIS_COPY[locale]
  for(const field of COACHING_FIELDS)assert.equal(analysisQuestionField(field.label[locale],locale),field.id)
  for(const [field,qs] of Object.entries(EXPRESS_ANALYSIS_QUESTION_VARIANTS[locale]))for(const q of qs)assert.equal(analysisQuestionField(q,locale),field)
  for(const [field,q] of Object.entries(EXPRESS_ANALYSIS_OPTIONAL_QUESTIONS[locale]))assert.equal(analysisQuestionField(q,locale),field)
  for(const [i,q] of copy.questions.entries())assert.equal(analysisQuestionField(q,locale),EXPRESS_ANALYSIS_FIELDS[i])
  assert.equal(analysisQuestionField(EXPRESS_ANALYSIS_LEGACY_ATTEMPTS[locale],locale),'attempts')
  assert.equal(analysisQuestionField(copy.questions[0]+' '+copy.questions[1],locale),null)
  assert.equal(analysisQuestionField(copy.questions[0]+' [recap complete]',locale),null)
  for(const personaId of PUBLIC_COACH_PERSONA_IDS){
   const fresh=newAnalysisProtocol({id,personaId,locale}),prompt=analysisVoiceInstruction(personaId,locale,fresh,template,'SELECTED_SKILLS')
   assert.match(prompt,/person before protocol/)
   assert.match(prompt,/Empathy throughout BOTH phases and closing/)
   assert.match(prompt,/original Google Express Diagnostic Form/)
   assert.match(prompt,/Three required existing submission fields remain required/)
   assert.match(prompt,/timer is informational only/)
   assert.match(prompt,/not a minimum, deadline or maximum/)
   assert.match(prompt,/No model tool is declared/)
   assert.ok(copy.duration.includes('5–20'))
   assert.ok(prompt.includes(template.sessionPrompt.body[locale]))
   assert.equal(prompt.split(template.sessionPrompt.body[locale]).length,2)
   assert.ok(prompt.includes('SELECTED_SKILLS'))
   for(const section of COACH_LIVE_PROMPT_SECTIONS)assert.ok(prompt.includes(section.heading))
   assert.equal(inspectCoachLivePrompt(prompt).sectionCount,9)
   for(const field of template.fields)assert.ok(prompt.includes(field.id+': '+field.question[locale]))
   assert.throws(()=>analysisVoiceInstruction(personaId,locale,fresh,null))
   const resumed=appendAnalysisTurn(fresh,{id:'p',role:'client',text:'PRIVATE_VALUE_NOT_IN_RESUME',field:'request',final:true})
   const resume=analysisVoiceInstruction(personaId,locale,resumed,template)
   assert.doesNotMatch(resume,/PRIVATE_VALUE_NOT_IN_RESUME/)
   assert.match(resume,/remaining core topics are occupation, biggestDifficulty, concernDuration, attempts, attemptsResult, idealOutcome, importance, alreadyDone, resources, sessionOutcome, priorityQuestion, extraContext/)
  }
 }
 assert.equal(analysisQuestionField('Вы много сил вкладываете, а результата пока нет. Что больше всего мешает вам сейчас?','ru'),'biggestDifficulty')
 assert.equal(analysisAnswerField('Не хочу обсуждать это','request','ru'),null)
 assert.equal(analysisAnswerField('Сколько стоит анализ?','request','ru'),null)
 assert.equal(analysisAnswerField('Who will see my answers?','request','en'),null)
 assert.equal(analysisAnswerField('¿Para qué esta pregunta?','request','es'),null)
 assert.equal(analysisAnswerField('Да, но пока ничего не вышло','attempts','ru'),'attempts')
 assert.equal(analysisAnswerField('Как выбрать новую работу?','priorityQuestion','ru'),'priorityQuestion')
 assert.equal(analysisAnswerField('Мне нужно немного времени чтобы подумать','request','ru'),null)
})


test('versioned session prompt: localized budget, independent protocol, immutable pin and draft edit',()=>{
 const source=authoredExpressAnalysisTemplate()
 assert.equal(validateExpressAnalysisTemplate(source),source)
 assert.equal(source.fields.filter(f=>f.core).length,13)
 assert.equal(source.fields.filter(f=>f.required).length,3)
 for(const locale of ['ru','en','es']){
  assert.ok(Array.from(source.sessionPrompt.body[locale]).length<=1300)
  for(const field of source.fields)assert.equal(analysisQuestionField(field.question[locale],locale),field.id)
 }
 const pin=expressAnalysisPromptPin(source)
 assert.equal(assertExpressAnalysisPromptPin(source,pin),source)
 assert.throws(()=>assertExpressAnalysisPromptPin(source,{...pin,promptSha256:'0'.repeat(64)}))
 assert.throws(()=>validateExpressAnalysisTemplate({...source,sessionPrompt:{...source.sessionPrompt,sha256:'0'.repeat(64)}}))
 const changed=structuredClone(source)
 changed.fields[0].question.ru='Unregistered question'
 assert.throws(()=>validateExpressAnalysisTemplate(changed))
 const edit=(locale,text)=>({collection:'sessionPrompt',id:'sessionPrompt',property:'body',locale,text})
 const draft=editExpressAnalysisPrompt(source,[edit('ru',source.sessionPrompt.body.ru+' Дополнение.')])
 assert.throws(()=>validateExpressAnalysisTemplate(draft))
 const draft2=editExpressAnalysisPrompt(draft,[edit('es',source.sessionPrompt.body.es+' Aclaración.')])
 const published=validateExpressAnalysisTemplate({...draft2,templateVersion:'studio-2-test'})
 assert.deepEqual(published.fields,source.fields)
 assert.deepEqual(published.scenario,source.scenario)
 assert.notEqual(published.sessionPrompt.sha256,pin.promptSha256)
 assert.throws(()=>assertExpressAnalysisPromptPin(published,pin))
 assert.equal(assertExpressAnalysisPromptPin(source,pin),source)
 assert.throws(()=>editExpressAnalysisPrompt(source,[edit('ru','[01 PERSONALITY]')]))
 assert.throws(()=>editExpressAnalysisPrompt(source,[edit('ru','a'.repeat(2001))]))
 assert.throws(()=>editExpressAnalysisPrompt(source,[edit('ru',''),edit('ru','test')]))
 assert.throws(()=>editExpressAnalysisPrompt(source,[{collection:'fields',id:'request',property:'question',locale:'ru',text:'x'}]))
 const privateTurn=appendAnalysisTurn(base(),turn('secret','SENSITIVE_ANSWER_NEVER_IN_PROMPT','request'))
 const instruction=analysisVoiceInstruction('merlin','ru',privateTurn,published,'PROFILE_OVERRIDE')
 assert.ok(instruction.includes(published.sessionPrompt.body.ru))
 assert.ok(instruction.includes('PROFILE_OVERRIDE'))
 assert.doesNotMatch(instruction,/SENSITIVE_ANSWER_NEVER_IN_PROMPT/)
})
test('targeted seed uses immutable rows and preserves already-published head',async()=>{
 const source=authoredExpressAnalysisTemplate(),versions=new Map();let head=null
 const db={async query(sql,args){
  if(sql.startsWith('insert into app_private.protocol_templates(')){
   if(!versions.has(args[2]))versions.set(args[2],args[3])
   return {rows:[]}
  }
  if(sql.startsWith('select payload from app_private.protocol_templates'))return {rows:versions.has(args[2])?[{payload:versions.get(args[2])}]:[]}
  if(sql.startsWith('insert into app_private.protocol_template_heads(')){head??=args[2];return {rows:[]}}
  if(sql.startsWith('select h.version,v.payload'))return {rows:head?[{version:head,payload:versions.get(head)}]:[]}
  throw Error('unexpected SQL')
 }}
 await assert.rejects(stageExpressAnalysisTemplate(db,{verifyOnly:true}))
 const result=await stageExpressAnalysisTemplate(db)
 assert.equal(result.templateVersion,source.templateVersion)
 const edit={collection:'sessionPrompt',id:'sessionPrompt',property:'body',locale:'en',text:source.sessionPrompt.body.en+' Extra detail.'}
 const published={...editExpressAnalysisPrompt(source,[edit]),templateVersion:'studio-2-test'}
 versions.set(published.templateVersion,published);head=published.templateVersion
 assert.equal((await stageExpressAnalysisTemplate(db)).templateVersion,head)
 assert.equal((await stageExpressAnalysisTemplate(db,{verifyOnly:true})).promptSha256,published.sessionPrompt.sha256)
 versions.set(source.templateVersion,{...source,timing:{kind:'invalid'}})
 await assert.rejects(stageExpressAnalysisTemplate(db),/SEED_MISMATCH/)
})

test('Express intake, account return and draft recovery preserve each published coach',()=>{
 assert.ok(PUBLIC_COACH_PERSONA_IDS.includes('dion'))
 for(const personaId of PUBLIC_COACH_PERSONA_IDS)for(const locale of ['ru','en','es']){
  const path='/'+locale+'/coaching/intake?express=1&coach='+personaId
  assert.equal(safePageAuthReturnPath(path,'my-coach-action',locale),true)
  assert.equal(safePageAuthReturnPath(path+'&attempt='+id,'my-coach-action',locale),true)
  const draft=analysisJournalDraft(newAnalysisProtocol({id,personaId,locale}),{...day,revision:1})
  assert.equal(readAnalysisJournal(draft,{personaId,locale,id}).protocol.personaId,personaId)
  assert.equal(readAnalysisJournal(draft,{personaId:personaId==='mira'?'dion':'mira',locale,id}),null)
 }
 assert.throws(()=>newAnalysisProtocol({id,personaId:'not-admitted',locale:'en'}),/PROTOCOL_INVALID/)
})

test('Express interview starts from the consented gesture only after the exact draft is saved',async()=>{
 const {readFileSync}=await import('node:fs')
 const {runInNewContext}=await import('node:vm')
 const panel=readFileSync(new URL('../components/express-analysis-voice-panel.jsx',import.meta.url),'utf8')
 const player=readFileSync(new URL('../components/my-coach-gemini-live.jsx',import.meta.url),'utf8')
 assert.match(panel,/onClick=\{event=>void prepare\(event\.nativeEvent\.isTrusted\)\}/)
 const a=panel.slice(panel.indexOf(' async function prepare('),panel.indexOf(' function record(turn)'))
 const b=player.slice(player.indexOf('  function startPreparedAnalysis('),player.indexOf('  function startPreparedSession('))
 for(const [trusted,voiceConsent,storageConsent,result,want] of [
  [false,true,true,true,[]],[true,false,true,true,[]],[true,true,false,true,[]],
  [true,true,true,false,['draft','prime','save','release']],
  [true,true,true,true,['draft','prime','save','connect','release']]
 ]){
  const order=[]
  const props={expressIntro:true,analysisSelection:{mode:'analysis',consent:true,voiceConsent:true,storageConsent:true,
   accountId:'test',sessionId:'draft-1',personaId:'mira',locale:'ru'}}
  const begin=runInNewContext(b+'\nstartPreparedAnalysis',{
   propsRef:{current:props},startPreparedSession:(_,scope,analysis)=>{assert.equal(scope.protocolId,'draft-1');assert.equal(analysis,true);order.push('connect');return true}
  })
  const prep=runInNewContext(a+'\nprepare',{
   busy:{current:false},recorder:{current:null},owner:'test',ready:true,voice:'test-voice',voiceConsent,storageConsent,
   coach:'mira',lang:'ru',attemptId:null,restored:null,ANALYSIS_SESSION_ID:'analysis',alive:{current:true},setSaveState:()=>assert.fail('unexpected error'),setConnectionEnded:()=>assert.fail('unexpected voice retry'),
   installRecord:()=>{order.push('draft');return {id:'draft-1'}},
   primeStandardVoiceOutput:()=>{order.push('prime');return {cancel:()=>order.push('release')}},
   persist:()=>{order.push('save');return Promise.resolve(result)},flushSync:fn=>fn(),voiceRef:{current:{startPreparedAnalysis:begin}}
  })
  await prep(trusted)
  assert.deepEqual(order,want)
  order.length=0
  assert.equal(begin({}, {owner:'wrong',protocolId:'draft-1',personaId:'mira',locale:'ru'}),false)
  assert.equal(begin({}, {owner:'test',protocolId:'stale',personaId:'mira',locale:'ru'}),false)
  assert.deepEqual(order,[])
 }
})
