import {normalizeMyCoachDraft} from '../lib/personal-coaching/protocol-draft.mjs'
import {coachOpeningTurn} from '../lib/coaching/coach-opening-entry.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {draftTranscriptPrefix} from '../lib/personal-coaching/protocol-draft.mjs'
import {coachProfileDraftRequestV3,coachProfileDraftTransitionV3,coachProfileDraftReplayV3,appendCoachProfileDraftReceiptV3,coachProfileDraftViewV3,coachProfileDraftActiveV3,coachProfileDraftRestartEligibleV3,restartCoachProfileDraftV3} from '../lib/coaching/coach-profile-draft-v3.mjs'
import {createCoachProfileSessionV3,replayCoachProfileSessionV3} from '../lib/coaching/coach-profile-session-v3.mjs'
import {coachOpeningProgress,coachOpeningProtocolSnapshot} from '../lib/coaching/coach-opening-protocol.mjs'
import {buildCoachProfileArchiveV3,validateCoachProfileArchiveV3} from '../lib/coaching/coach-profile-archive-v3.mjs'
import {COACH_PROFILE_AXES,COACH_PROFILE_VERSION,coachProfileProgress,coachProfileProtocolSnapshot} from '../lib/coaching/coach-profile-intake.mjs'
import {COACH_PROFILE_REVIEW_VERSION} from '../lib/coaching/coach-profile-review.mjs'
const id='33333333-3333-4333-8333-333333333333',time='2026-11-25T12:00:00.000Z'
function fixture(courseSessionId='introductory',locale='en'){
 const personaId='mira'
 const client={en:['Yes','Alice','Personal profile','I feel calm','Yes'],
  ru:['Да','Алиса','Личный профиль','Чувствую спокойствие','Да'],
  es:['Sí','Alicia','Perfil personal','Me siento tranquila','Sí']}[locale]
 const opening=coachOpeningProtocolSnapshot(coachOpeningProgress({turns:client,locale,personaId}))
 assert.equal(opening.completed,true)
 assert.equal(opening.focus,'profile')
 const turns=client.flatMap(content=>[{role:'user',content},{role:'assistant',content:'Opening response'}])
 return {revision:1,courseSessionId,protocol:{id,courseSessionId,locale,personaId,turns,opening,startedAt:time,completedAt:time}}
}
const restartDecision={mode:'restart',coachId:'max',chosenAt:'2026-11-25T12:07:00.000Z',request:'a'.repeat(64),sessionId:'owner-auth-session',consentRevision:4}
function withArchive(value){
 const block=buildCoachProfileArchiveV3(value.serverLedger)
 const key=block.track==='outer'?'lifeBalanceCheckin':'meaningAxesCheckin'
 return {...value,protocol:{...value.protocol,[key]:{block,receipt:'f'.repeat(64)}}}
}
const action=(value,action,extra={})=>({action,id,revision:value.revision,consent:true,...extra})
function step(value,kind,extra={}){
 const result=coachProfileDraftTransitionV3(value,action(value,kind,extra),value.recoveryDecision?.chosenAt||time)
 return {...value,revision:value.revision+1,protocol:result.protocol,profileDirectorV3:result.profileDirectorV3,
  serverLedger:result.serverLedger}
}
function answer(value,content){
 const q=coachProfileDraftViewV3(value).pending
 return step(value,'profile-answer',{questionId:q.id,questionTurnId:q.turnId,content})
}
test('typed private profile owns exact acknowledged draft revision and never invents an opening source',()=>{
 let draft=fixture(),length=draft.protocol.turns.length
 draft=step(draft,'profile-start')
 assert.equal(draft.protocol.turns.length,length)
 assert.equal(draft.serverLedger,null)
 const first=coachProfileDraftViewV3(draft).pending
 assert.equal(first.axis,'body_health')
 assert.equal(first.slot,'current')
 assert.equal(coachProfileDraftActiveV3(draft),true)
 for(const bad of [{...action(draft,'profile-answer',{questionId:first.id,questionTurnId:first.turnId,content:'9'}),revision:1},
  action(draft,'profile-answer',{questionId:first.id,questionTurnId:'forged',content:'9'}),
  action(draft,'profile-answer',{questionId:first.id,questionTurnId:first.turnId,content:'9',ledger:{}})])
  assert.throws(()=>coachProfileDraftTransitionV3(draft,bad,time),/COACH_PROFILE_DRAFT_INVALID/)
 draft=answer(draft,'0')
 const block=buildCoachProfileArchiveV3(draft.serverLedger)
 assert.equal(block.snapshot.ratings[0].current.value,0)
 assert.equal(block.bindings[0].questionTurnIndex,length)
 assert.equal(validateCoachProfileArchiveV3(block,draft.protocol).prefix.length,length+2)
 draft=step(draft,'profile-close')
 assert.equal(coachProfileDraftViewV3(draft).closed,true)
 assert.equal(coachProfileDraftActiveV3(draft),false)
 assert.equal(buildCoachProfileArchiveV3(draft.serverLedger).snapshot.closed,true)
})
test('inner course uses a separate track; no consent or legacy overwrite',()=>{
 let draft=fixture('meaning_axes_inner_growth')
 assert.throws(()=>coachProfileDraftRequestV3({...action(draft,'profile-start'),consent:false}),/COACH_PROFILE_DRAFT_INVALID/)
 assert.throws(()=>coachProfileDraftTransitionV3({...draft,protocol:{...draft.protocol,profileCheckin:{ratings:[{}]}}},action(draft,'profile-start'),time),/COACH_PROFILE_DRAFT_INVALID/)
 draft=step(draft,'profile-start')
 assert.equal(coachProfileDraftViewV3(draft).track,'inner')
 assert.equal(coachProfileDraftViewV3(draft).pending.slot,'pair')
 draft=answer(draft,'3 / 8')
 const block=buildCoachProfileArchiveV3(draft.serverLedger)
 assert.equal(block.snapshot.ratings[0].current.value,3)
 assert.equal(block.snapshot.ratings[0].desired.value,8)
})
test('exact typed profile receipts survive later actions and explicit Restart without duplicating answers',()=>{
 const requestId=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0')
 const apply=(value,input)=>{
  const change=coachProfileDraftTransitionV3(value,input,time)
  return {...value,...change,revision:value.revision+1,profileDraftReceipts:appendCoachProfileDraftReceiptV3(value,input)}
 }
 let state=fixture()
 const start={...action(state,'profile-start'),requestId:requestId(1)}
 assert.equal(coachProfileDraftReplayV3(state,start),null)
 state=apply(state,start)
 const prompt=coachProfileDraftViewV3(state).pending
 const answer={...action(state,'profile-answer',{questionId:prompt.id,questionTurnId:prompt.turnId,content:'0'}),requestId:requestId(2)}
 state=withArchive(apply(state,answer))
 const before=structuredClone(state)
 assert.equal(coachProfileDraftReplayV3(state,start).resultRevision,2)
 assert.equal(coachProfileDraftReplayV3(state,answer).resultRevision,3)
 assert.deepEqual(state,before,'receipt checking must not re-run the Director')
 for(const delta of [{content:'9'},{revision:state.revision},{questionTurnId:'another-prompt'},{id:'44444444-4444-4444-8444-444444444444'}])
  assert.throws(()=>coachProfileDraftReplayV3(state,{...answer,...delta}),/COACH_PROFILE_DRAFT_INVALID/)
 assert.equal(coachProfileDraftReplayV3(state,{...answer,requestId:requestId(3)}),null,'an unknown operation is still subject to the server CAS')
 assert.throws(()=>appendCoachProfileDraftReceiptV3(state,answer),/COACH_PROFILE_DRAFT_INVALID/)
 const restarted={...restartCoachProfileDraftV3(state,restartDecision),revision:state.revision+1}
 assert.equal(coachProfileDraftReplayV3(restarted,answer).resultRevision,3)
 assert.equal(restarted.profileDirectorV3,undefined)
 assert.deepEqual(restarted.profileDraftReceipts,state.profileDraftReceipts)
 assert.equal(normalizeMyCoachDraft({...fixture(),profileDraftReceipts:state.profileDraftReceipts}).profileDraftReceipts,undefined)
 assert.equal(coachProfileDraftReplayV3(state,action(state,'profile-close')),null,'legacy clients remain CAS-only')
 for(const invalid of [undefined,'wrong',12])assert.throws(()=>coachProfileDraftRequestV3({...start,requestId:invalid}),/COACH_PROFILE_DRAFT_INVALID/)
})
test('explicit profile Restart retains exact signed history and clock; fresh answers alone form the new traversal',()=>{
 for(const courseSessionId of ['introductory','meaning_axes_inner_growth'])for(const locale of ['en','ru','es']){
  const initial=fixture(courseSessionId,locale)
  let old=step(initial,'profile-start')
  old=answer(old,courseSessionId==='introductory'?'0':'3 / 8')
  old=answer(old,{en:'Skip',ru:'Пропустить',es:'Omitir'}[locale])
  old=withArchive({...old,sessionClock:{serverMarker:'unchanged'},protocol:{...old.protocol,durationSeconds:420}})
  const prior=structuredClone(old),pending=coachProfileDraftViewV3(old).pending
  assert.equal(coachProfileDraftRestartEligibleV3(old),true)
  const restarted=restartCoachProfileDraftV3(old,restartDecision)
  assert.deepEqual(old,prior)
  assert.equal(restarted.protocol.id,id)
  assert.equal(restarted.courseSessionId,courseSessionId)
  assert.equal(restarted.protocol.personaId,'mira')
  assert.equal(restarted.privateCoachId,'max')
  assert.equal(restarted.privateProfileV3Requested,true)
  assert.equal(restarted.protocol.durationSeconds,420)
  assert.deepEqual(restarted.sessionClock,old.sessionClock)
  assert.deepEqual(restarted.protocol.turns,old.protocol.turns)
  assert.equal(restarted.profileDirectorV3,undefined)
  assert.equal(coachProfileDraftViewV3(restarted),null)
  assert.equal(restarted.protocol.lifeBalanceCheckin,undefined)
  assert.equal(restarted.protocol.meaningAxesCheckin,undefined)
  assert.equal(restarted.traversalHistory.length,1)
  const historical=restarted.traversalHistory[0]
  const key=courseSessionId==='introductory'?'lifeBalanceCheckin':'meaningAxesCheckin'
  assert.deepEqual(historical[key],old.protocol[key])
  assert.deepEqual(historical.profileDirectorV3,old.profileDirectorV3)
  assert.equal(historical.startTurnIndex,0)
  assert.equal(historical.endTurnIndex,old.protocol.turns.length)
  assert.equal(restarted.traversal.startTurnIndex,old.protocol.turns.length)
  assert.equal(restarted.traversal.reopenedProfileFields.length,17)
  assert.deepEqual(validateCoachProfileArchiveV3(historical[key].block,restarted.protocol).block,old.protocol[key].block)
  assert.equal(restartCoachProfileDraftV3(restarted,restartDecision),restarted)
  assert.throws(()=>restartCoachProfileDraftV3(restarted,{...restartDecision,coachId:'mira'}),/COACH_PROFILE_DRAFT_INVALID/)
  const emptyRestart=restartCoachProfileDraftV3(restarted,{...restartDecision,request:'b'.repeat(64),chosenAt:'2026-11-25T12:07:01.000Z'})
  assert.deepEqual(emptyRestart.traversalHistory,restarted.traversalHistory)
  assert.throws(()=>step(restarted,'profile-start'),/COACH_PROFILE_DRAFT_INVALID/)
  assert.throws(()=>step({...restarted,protocol:{...restarted.protocol,opening:initial.protocol.opening}},'profile-start'),/COACH_PROFILE_DRAFT_INVALID/)
  const freshOpening=fixture(courseSessionId,locale).protocol
  let fresh=step({...restarted,protocol:{...restarted.protocol,opening:freshOpening.opening,
   turns:[...restarted.protocol.turns,...freshOpening.turns]}},'profile-start')
  const first=coachProfileDraftViewV3(fresh).pending
  assert.equal(first.axis,Object.keys(createCoachProfileSessionV3(fresh.profileDirectorV3.ledger).rows)[0])
  assert.notEqual(first.id,pending.id)
  const blank=replayCoachProfileSessionV3(createCoachProfileSessionV3(fresh.profileDirectorV3.ledger),fresh.profileDirectorV3.ledger.events)
  assert.equal(Object.values(blank.rows).some(row=>row.current.status==='confirmed'||row.desired.status==='confirmed'),false)
  assert.equal(fresh.serverLedger,null)
  assert.throws(()=>step(fresh,'profile-answer',{questionId:pending.id,questionTurnId:pending.turnId,content:'9'}),/COACH_PROFILE_DRAFT_INVALID/)
  fresh=answer(fresh,courseSessionId==='introductory'?'7':'4 / 9')
  const block=buildCoachProfileArchiveV3(fresh.serverLedger)
  assert.equal(block.bindings.length,1)
  assert.ok(block.bindings[0].questionTurnIndex>=restarted.traversal.startTurnIndex)
  assert.equal(block.snapshot.ratings[0].current.value,courseSessionId==='introductory'?7:4)
  assert.deepEqual(fresh.traversalHistory,restarted.traversalHistory)
 }
})
test('profile Restart keeps legacy signed results and rejects wrong owner-writer state, source mutation and implicit choices',()=>{
 const state=withArchive(answer(step(fixture(),'profile-start'),'5'))
 const archivedOnly={...state};delete archivedOnly.profileDirectorV3
 assert.equal(coachProfileDraftRestartEligibleV3(archivedOnly),true)
 const fresh=restartCoachProfileDraftV3(archivedOnly,restartDecision)
 assert.deepEqual(fresh.traversalHistory[0].lifeBalanceCheckin,state.protocol.lifeBalanceCheckin)
 assert.equal(fresh.protocol.lifeBalanceCheckin,undefined)
 const closed=withArchive(step(state,'profile-close'))
 assert.equal(coachProfileDraftRestartEligibleV3(closed),true)
 assert.equal(restartCoachProfileDraftV3(closed,restartDecision).traversalHistory[0].lifeBalanceCheckin.block.snapshot.closed,true)
 for(const bad of [{...state,courseSessionId:'life_direction'},
  {...state,courseGate:{}},
  {...state,protocol:{...state.protocol,courseSessionId:'meaning_axes_inner_growth'}},
  {...state,protocol:{...state.protocol,turns:state.protocol.turns.map((turn,index)=>index===state.protocol.turns.length-1?{...turn,content:'9'}:turn)}},
  {...state,profileDirectorV3:{...state.profileDirectorV3,prefixLength:1}},
  {...state,profileDirectorV3:{...state.profileDirectorV3,ledger:{...state.profileDirectorV3.ledger,courseSessionId:'meaning_axes_inner_growth'}}},
  {...state,protocol:{...state.protocol,lifeBalanceCheckin:undefined}}]){
  assert.equal(coachProfileDraftRestartEligibleV3(bad),false)
  assert.throws(()=>restartCoachProfileDraftV3(bad,restartDecision),/COACH_PROFILE_DRAFT_INVALID/)
 }
 for(const decision of [{...restartDecision,mode:'continue'},{...restartDecision,request:'unverified'},
  {...restartDecision,sessionId:''},{...restartDecision,consentRevision:-1},{...restartDecision,coachId:'unknown'}])
  assert.throws(()=>restartCoachProfileDraftV3(state,decision),/COACH_PROFILE_DRAFT_INVALID/)
 assert.throws(()=>coachProfileDraftRequestV3(action(state,'profile-restart')),/COACH_PROFILE_DRAFT_INVALID/)
})
test('legacy introductory inner ratings restart in their original parser without becoming outer v3 observations',()=>{
 for(const version of [COACH_PROFILE_VERSION,COACH_PROFILE_REVIEW_VERSION]){
 const before=fixture()
 const checkin={...coachProfileProtocolSnapshot(coachProfileProgress({locale:'en',turns:['3 / 8']})),version}
 const old={...before,protocol:{...before.protocol,profileCheckin:checkin,turns:[...before.protocol.turns,
  {role:'user',content:'3 / 8'},{role:'assistant',content:'Acknowledged'}]}}
 assert.equal(coachProfileDraftRestartEligibleV3(old),true)
 const next=restartCoachProfileDraftV3(old,restartDecision)
 assert.equal(next.privateProfileV3Requested,undefined)
 assert.equal(next.protocol.profileCheckin,undefined)
 assert.equal(next.traversal.profileVersion,version)
 assert.equal(next.traversal.profileTrack,'inner')
 assert.equal(next.traversal.reopenedProfileFields.length,16)
 assert.equal(next.traversal.reopenedProfileFields[0],COACH_PROFILE_AXES[0].id+':current')
 assert.deepEqual(next.traversalHistory[0].profileCheckin,checkin)
 assert.deepEqual(next.protocol.turns,old.protocol.turns)
 const active=coachProfileProgress({locale:'en',turns:next.protocol.turns.slice(next.traversal.startTurnIndex)})
 assert.equal(active.ratings.length,0)
 assert.equal(active.completed,false)
 const repeated=restartCoachProfileDraftV3(next,{...restartDecision,request:'b'.repeat(64)})
 assert.deepEqual(repeated.traversalHistory,next.traversalHistory)
 const changed={...old,protocol:{...old.protocol,profileCheckin:{...checkin,ratings:checkin.ratings.map(row=>({...row,current:9}))}}}
 assert.equal(coachProfileDraftRestartEligibleV3(changed),false)
 }
})
test('route preserves owner authentication, origin, rate, CAS and hides private ledger',()=>{
 const route=readFileSync(new URL('../app/api/app/my-coach/draft/route.js',import.meta.url),'utf8')
 const store=readFileSync(new URL('../lib/app/my-coach-protocol-drafts.js',import.meta.url),'utf8')
 for(const marker of ['auth.verified()','requireSameOrigin(request,config)','x-hh-account-id','HH_MY_COACH_PROFILE_V3_ENABLED','my-coach-profile-step','stepCoachProfileDraft(config,actor,input,{headers:request.headers})'])assert.ok(route.includes(marker),marker)
 for(const marker of ['pg_advisory_xact_lock','row.revision!==input.revision','state=\'active\' and revision=$5','coachProfileDraftActiveV3(old))throw conflict()','issueCoachProfileArchiveProof(config,actor,step.serverLedger)','const {profileDirectorV3,profileDraftReceipts,courseGate,draftCourseReview,draftReviewProcessing,recoveryDecision,entryRecoverySessionId,traversalHistory,sessionClock,lastSubstantiveEventAt,...visible}=value','publicDraft(item,false,template)'])assert.ok(store.includes(marker),marker)
})


test('public draft projection strips both private Director ledgers and exposes only explicit step projections',()=>{
 const store=readFileSync(new URL('../lib/app/my-coach-protocol-drafts.js',import.meta.url),'utf8')
 const projection=store.slice(store.indexOf('function publicDraft('),store.indexOf('export async function saveCoachDraft'))
 assert.match(projection,/const \{profileDirectorV3,profileDraftReceipts,courseGate,draftCourseReview,draftReviewProcessing,recoveryDecision,entryRecoverySessionId,traversalHistory,sessionClock,lastSubstantiveEventAt,\.\.\.visible\}=value/)
 assert.match(projection,/includeProfile&&profileDirectorV3\?\{profileStep:coachProfileDraftViewV3\(value\)\}/)
 assert.match(projection,/includeProfile&&courseGate\?\{courseGateStep:coachCourseGateView\(value,template\)\}/)
 assert.match(projection,/value=processCoachDraftReview\(value,template\)/)
 assert.match(projection,/const savedReview=courseGate\|\|draftReviewProcessing\?\.state==='pending'\?null:draftCourseReview/)
 assert.match(projection,/courseGateArchive:\{review:courseGate\.review\|\|null,scenarioVersion:courseGate\.scenarioVersion\|\|null\}/)
 assert.doesNotMatch(projection,/\.\.\.(?:profileDirectorV3|profileDraftReceipts|courseGate|draftCourseReview|value)\b/)
})

test('private resume UI keeps typed profile actions and normal checkpoints mutually exclusive',()=>{
 const ui=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const route=readFileSync(new URL('../app/api/app/my-coach/draft/route.js',import.meta.url),'utf8')
 for(const marker of ['data-coach-private-profile-v3','setProfileV3Enabled(result.profileV3Enabled===true)','profileV3Ref.current=structured','profileV3FaultRef.current=true','if(structured&&!structured.step.closed)draftRevision=structured.revision','if(restoredDraft&&!restoredGeminiChatAuthorized)forceLocal=true',"const restoredGeminiChatAuthorized=writtenChatEntry&&restoredWrittenChat&&restoredDraft&&coachEngine==='gemini_paid'&&geminiEngineReady&&!freshPrivateProfile&&!courseGate&&!profileV3","setRestoredWrittenChat(Boolean(writtenChatEntry&&ordinaryVoice&&item.id===exactChannelDraftId&&recovered.courseSessionId===INTRODUCTORY_COACH_SESSION_ID&&(item.activeCoachId||item.personaId)===personaId))",'profileV3Ref.current&&!profileV3Ref.current.step.closed','questionTurnId:q.turnId','restoredProfileProof.current=coachProfileArchiveEnvelope(p)'])assert.ok(ui.includes(marker),marker)
 const profile=ui.slice(ui.indexOf('  function applyPrivateProfileReceipt('),ui.indexOf('  async function runCourseGate('))
 assert.match(profile,/p\.personaId!==\(protocolOriginPersonaRef\.current\|\|personaId\)/)
 assert.match(profile,/\(item\.privateCoachId\|\|p\.personaId\)!==personaId/)
 assert.ok(route.includes("profileV3Enabled:process.env.HH_MY_COACH_PROFILE_V3_ENABLED==='true'"))
})


test('fresh private profile opening keeps six gates and hands off rather than asking legacy inner scores',()=>{
 const input={locale:'en',openingHistory:['Yes','Alice','Personal profile','I feel calm'],message:'Yes'}
 const legacy=coachOpeningTurn(input,'mira')
 const privateReply=coachOpeningTurn({...input,deferProfileToPrivateDirector:true},'mira')
 assert.equal(privateReply.openingProgress.completed,true)
 assert.equal(privateReply.openingProgress.answers.focus.kind,'profile')
 assert.match(privateReply.message,/start the private profile check-in/)
 assert.notEqual(legacy.message,privateReply.message)
 const incomplete=coachOpeningTurn({locale:'en',openingHistory:[],message:'Yes',deferProfileToPrivateDirector:true},'mira')
 assert.equal(incomplete.openingProgress.completed,false)
 const after=coachOpeningTurn({...input,openingHistory:[...input.openingHistory,'Yes'],message:'5',deferProfileToPrivateDirector:true},'mira')
 assert.equal(after.stage,'profile_handoff')
 assert.equal(after.profileProgress,undefined)
})
test('new private profile entry is capability gated and never starts a voice provider',()=>{
 const ui=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const gate=readFileSync(new URL('../components/my-coach-greeting-gate.jsx',import.meta.url),'utf8')
 const route=readFileSync(new URL('../app/api/app/my-coach/draft/route.js',import.meta.url),'utf8')
 assert.match(ui,/if\(!accountId\|\|!protocolOwnerReady\|\|intent\?\.accountId!==accountId/)
 assert.match(ui,/privateProfileEnabled=\{protocolOwnerReady&&profileV3Enabled\}/)
 assert.match(ui,/if\(privateProfile&&\(!profileV3Enabled\|\|(?:!protocolOwnerRef\.current\|\|)?!coachProfileTrackForCourse\(id\)\)\)return false/)
 assert.match(ui,/if\(privateProfile\)\{toggleComposer\(\);return true\}/)
 assert.match(ui,/if\(freshPrivateProfile\)forceLocal=true/)
 assert.match(ui,/deferProfileToPrivateDirector:freshPrivateProfile/)
 assert.match(ui,/if\(freshProfileAwaiting\)return null/)
 assert.match(ui,/privateResumeVoice=restoredDraft&&\(restoredPrivateVoice\|\|restoredStandardVoice\)&&!restoredRelay&&!freshPrivateProfile&&\s*!profileV3&&!profileV3Busy&&!profileV3Fault&&!courseGate&&!courseGateBusy&&!courseGateAttemptRef\.current/)
 assert.match(ui,/const standardVoice=Boolean\(result\.standardVoiceResume===true&&standardScenarioTopic\(recovered\.courseSessionId\)&&\s*!writtenChatEntry&&!isClarity&&!thematic&&!structured&&!recovered\.privateProfileV3Requested\)/)
 assert.match(ui,/const standardModuleVoiceAdmitted=Boolean\(standardModule&&geminiCapabilities\.standard_module_live===true&&protocolOwnerReady&&\s*\(!restoredDraft\|\|restoredStandardVoice&&privateResumeVoice\)[^]*?lockedCoachSessionVoice\(personaId,conversationLang\)\)/)
 assert.match(ui,/privateTextOnly&&!privateResumeVoice\?<span data-coach-private-text-resume/)
 assert.match(gate,/chooseSession\(MEANING_AXES_COACH_SESSION_ID,\{privateProfile:true\}\)/)
 assert.match(route,/params.get\('view'\)==='capabilities'/)
 assert.match(route,/profileV3Enabled:process.env.HH_MY_COACH_PROFILE_V3_ENABLED==='true'/)
})


test('private profile entry preference survives checkpoint/resume without enabling a new provider or changing course',()=>{
 const raw=fixture(),value={...raw,protocol:{...raw.protocol,methodId:'grow'}}
 const normalized=normalizeMyCoachDraft({...value,privateProfileV3Requested:true})
 assert.equal(normalized.privateProfileV3Requested,true)
 assert.equal(normalizeMyCoachDraft(normalized).privateProfileV3Requested,true)
 assert.equal(normalizeMyCoachDraft(value).privateProfileV3Requested,undefined)
 assert.throws(()=>normalizeMyCoachDraft({...value,privateProfileV3Requested:'true'}),/MY_COACH_DRAFT_INVALID/)
 const other={...value,courseSessionId:'life_direction',protocol:{...value.protocol,courseSessionId:'life_direction'}}
 assert.throws(()=>normalizeMyCoachDraft({...other,privateProfileV3Requested:true}),/MY_COACH_DRAFT_INVALID/)
 const ui=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const store=readFileSync(new URL('../lib/app/my-coach-protocol-drafts.js',import.meta.url),'utf8')
 assert.match(ui,/setFreshPrivateProfile\(recovered.privateProfileV3Requested===true\)/)
 assert.match(store,/Boolean\(old.privateProfileV3Requested\)!==Boolean\(value.privateProfileV3Requested\)/)
})


test('typed profile continuation preserves the acknowledged unanswered opening transcript',()=>{
 let value=fixture()
 const old=value.protocol.turns
 old.splice(2,0,{role:'user',content:'An earlier unanswered message',unanswered:true})
 old.push({role:'user',content:'A trailing unanswered message',unanswered:true})
 const prior=structuredClone(value.protocol),length=old.length
 value=step(value,'profile-start')
 assert.deepEqual(value.protocol.turns,prior.turns)
 value=answer(value,'6')
 assert.deepEqual(value.protocol.turns.slice(0,length),prior.turns)
 assert.equal(draftTranscriptPrefix(prior,value.protocol),true)
 assert.equal(buildCoachProfileArchiveV3(value.serverLedger).bindings[0].questionTurnIndex,length)
 value=answer(value,'7')
 assert.deepEqual(value.protocol.turns.slice(0,length),prior.turns)
})
test('checkpoint cannot clear pending marker without an appended adjacent assistant turn',()=>{
 const previous=fixture().protocol
 previous.turns=[{role:'user',content:'Pending',unanswered:true}]
 const row={role:'user',content:'Pending'}
 const other={role:'user',content:'Another request',unanswered:true}
 const reply={role:'assistant',content:'Reply'}
 const check=turns=>draftTranscriptPrefix(previous,{...previous,turns})
 assert.equal(check([row]),false)
 assert.equal(check([row,other]),false)
 assert.equal(check([row,other,reply]),false)
 assert.equal(check([previous.turns[0],other,reply]),true)
 assert.equal(check([row,reply]),true)
 assert.equal(check([row,reply,other]),true)
 const older={...previous,turns:[previous.turns[0],other]}
 assert.equal(draftTranscriptPrefix(older,{...older,turns:[row,other,reply]}),false)
})
