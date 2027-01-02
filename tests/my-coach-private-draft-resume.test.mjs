import './coach-chat-inbox.test.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createCoachDraftQueue} from '../lib/personal-coaching/protocol-draft-queue.mjs'
import {coachDraftReceiptMatches} from '../lib/personal-coaching/protocol-draft.mjs'
// Keep raw-source authorization regressions in the existing required suite.
import './coach-uncertain-source-review.test.mjs'

test('resume binds the inner protocol ID, course, author and exact private handoff revision before hydration',()=>{
 const id='abcd1234-abcd-4321-8123-abcdef123456'
 const item={id,revision:4,courseSessionId:'clarity_day_1',personaId:'mira'}
 const draft={...item,protocol:{id:id.toUpperCase(),personaId:'mira'}}
 assert.equal(coachDraftReceiptMatches(item,draft,'mira',false),true)
 const receipt={mode:'continue',chosenAt:'2026-11-30T12:00:00.000Z'}
 assert.equal(coachDraftReceiptMatches(item,{...draft,revision:5},'mira',false,receipt),true)
 assert.equal(coachDraftReceiptMatches(item,draft,'mira',false,receipt),false)
 assert.equal(coachDraftReceiptMatches(item,{...draft,revision:5},'mira',false,{...receipt,mode:'restart'}),false)
 assert.equal(coachDraftReceiptMatches(item,draft,'max',false),false)
 assert.equal(coachDraftReceiptMatches(item,{...draft,revision:5},'max',false,receipt),false)
 for(const mismatch of [{id:'other'},{revision:3},{revision:5},{courseSessionId:'introductory'},
   {protocol:{...draft.protocol,id:'other'}},{protocol:{...draft.protocol,personaId:'max'}}])
   assert.equal(coachDraftReceiptMatches(item,{...draft,...mismatch},'mira',false),false)
 const handoff={...item,courseSessionId:'introductory',privateHandoff:true,activeCoachId:'mira'}
 const moved={...draft,courseSessionId:handoff.courseSessionId,revision:5}
 assert.equal(coachDraftReceiptMatches(handoff,moved,'max',true),true)
 assert.equal(coachDraftReceiptMatches(handoff,moved,'max',false),false)
 assert.equal(coachDraftReceiptMatches(handoff,moved,'mira',true),false)
 assert.equal(coachDraftReceiptMatches(handoff,moved,'mira',true,receipt),true)
})
test('restored revision continues, never resets',async()=>{
 const calls=[];const queue=createCoachDraftQueue(async(revision,value)=>{calls.push(revision);return {id:value.protocol.id,revision,saved:true}},()=>{},8)
 queue.offer({courseSessionId:'introductory',protocol:{id:'test',turns:[{role:'user',content:'First'}]}})
 assert.equal(await queue.flush(),9);assert.deepEqual(calls,[9])
})
test('Send prevents focus loss after mouse press and synthesized touch press',()=>{
 const ui=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const composer=ui.slice(ui.indexOf('data-coach-composer-field'))
 assert.match(composer,/type="submit"\s+onMouseDown=\{event=>\{if\(event\.button===0&&document\.activeElement===composerRef\.current\)event\.preventDefault\(\)\}\}/)
})
test('owner and revision guards preserve the first-party restored session',()=>{
 const ui=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const server=readFileSync(new URL('../lib/app/my-coach-protocol-drafts.js',import.meta.url),'utf8')
 assert.match(ui,/initialDraftRevision.current=result.draft.revision/)
 // Restored sessions default to first-party; only a consented, exact ordinary written Paid handoff is eligible for external chat.
 assert.match(ui,/const privateTextOnly=\(restoredDraft&&!restoredRelay\)\|\|freshPrivateProfile/)
 assert.match(ui,/if\(privateTextOnly&&!privateResumeVoice\)return await sendMessage\(draft.trim\(\),\{forceLocal:true\}\)/)
 assert.match(ui,/if\(privateTextOnly&&voiceTurn&&!privateResumeVoice\)return null/)
 assert.ok(ui.includes('if(restoredDraft&&!restoredGeminiChatAuthorized)forceLocal=true'))
 assert.ok(ui.includes("const restoredGeminiChatAuthorized=writtenChatEntry&&restoredWrittenChat&&restoredDraft&&coachEngine==='gemini_paid'&&geminiEngineReady&&!freshPrivateProfile&&!courseGate&&!profileV3"))
 assert.ok(ui.includes("setRestoredWrittenChat(Boolean(writtenChatEntry&&ordinaryVoice&&item.id===exactChannelDraftId&&recovered.courseSessionId===INTRODUCTORY_COACH_SESSION_ID&&(item.activeCoachId||item.personaId)===personaId))"))
 assert.match(ui,/if\(freshPrivateProfile\)forceLocal=true/)
 assert.match(server,/row.state!=='active'\|\|row.revision!==input.revision/)
})
test('reviewed draft retains selected course and finalized tombstone cannot recreate deleted report',()=>{
 const archive=readFileSync(new URL('../components/app/my-coach-draft-archive.jsx',import.meta.url),'utf8')
 const server=readFileSync(new URL('../lib/app/my-coach-protocol-drafts.js',import.meta.url),'utf8')
 const writer=readFileSync(new URL('../lib/app/personal-coaching.js',import.meta.url),'utf8')
 assert.ok(archive.includes('courseSessionId:item.courseSessionId'))
 assert.ok(server.includes('protocol.courseSessionId!==old.courseSessionId'))
 assert.ok(writer.includes('const draft=await assertCoachDraftReview(db,actor,config,protocol,input.draftRevision,template,row,readBindings)'))
 assert.ok(server.includes('coachDraftReviewDecision(row,revision,Boolean(existing))'))
 assert.ok(server.includes("if(decision==='conflict')throw conflict()"))
 assert.match(writer,/if\(draft\?\.state==='finalized'&&!existing\)throw new AppError\('MY_COACH_PROTOCOL_CONFLICT',409\)/)
})

import {recoverPrivateOpeningScope} from '../lib/personal-coaching/private-draft-resume.mjs'
import {coachOpeningProgress,coachOpeningProtocolSnapshot} from '../lib/coaching/coach-opening-protocol.mjs'
test('private resume preserves explicitly confirmed returning identity and continuity without provider consent',()=>{
 const messages=['Yes','Correct','Continue','goal','I feel calm','Yes']
 const priorSession={name:'Mary',topic:'Work'}
 const opening=coachOpeningProtocolSnapshot(coachOpeningProgress({locale:'en',personaId:'mira',turns:messages,allowPrior:true,priorSession}))
 const turns=messages.flatMap(content=>[{role:'user',content},{role:'assistant',content:'next'}])
 const recovered=recoverPrivateOpeningScope({locale:'en',personaId:'mira',opening,turns})
 assert.equal(recovered.matched,true)
 const actual=coachOpeningProtocolSnapshot(coachOpeningProgress({locale:'en',personaId:'mira',turns:messages,...recovered}))
 assert.deepEqual(actual,opening)
 assert.equal(recovered.priorSession.name,'Mary')
})
test('missing or mismatched opening is not promoted to a recovered fact',()=>{
 const recovered=recoverPrivateOpeningScope({personaId:'mira',locale:'en',turns:[{role:'user',content:'Yes'},{role:'assistant',content:'Name?' }],opening:{name:'Fake',completed:true}})
 assert.equal(recovered.matched,false);assert.equal(recovered.allowPrior,false)
})

import {normalizeMyCoachDraft,inheritStoredDialogueRelease} from '../lib/personal-coaching/protocol-draft.mjs'
import {ACTIVE_CLARITY_DIALOGUE_RELEASE} from '../lib/coaching/clarity-scenario-releases.mjs'
import {normalizeMyCoachProtocol} from '../lib/personal-coaching/session-protocol.mjs'
import {sameMyCoachProtocol} from '../lib/personal-coaching/protocol-archive.mjs'
test('Clarity drafts, retries and reviewed archives retain the pinned dialogue release',()=>{
 const courseSessionId='clarity_day_1'
 const protocol={id:'11111111-1111-4111-8111-111111111111',courseSessionId,personaId:'mira',locale:'ru',
  startedAt:'2026-11-25T12:00:00.000Z',completedAt:'2026-11-25T12:00:01.000Z',turnLayout:'chronological',
  turns:[{role:'assistant',content:'Здравствуйте'}]}
 const read=raw=>normalizeMyCoachDraft({courseSessionId:raw.courseSessionId,protocol:raw}).protocol
 const legacy=read(protocol),historical=read({...protocol,dialogueRelease:'clarity-20261128-topic'})
 assert.equal(Object.hasOwn(legacy,'dialogueRelease'),false)
 assert.equal(historical.dialogueRelease,'clarity-20261128-topic')
 assert.deepEqual(read(historical),historical)
 assert.ok(draftTranscriptPrefix(historical,read({...historical,turns:[...historical.turns,{role:'user',content:'Да'}]})))
 assert.equal(draftTranscriptPrefix(legacy,historical),false)
 assert.equal(draftTranscriptPrefix(historical,legacy),false)
 const revised=read({...protocol,dialogueRelease:'clarity-20261129-contact'})
 assert.equal(draftTranscriptPrefix(historical,revised),false)
 assert.equal(inheritStoredDialogueRelease(legacy,legacy),legacy)
 assert.equal(inheritStoredDialogueRelease(legacy,{...historical,id:'different'}),legacy)
 assert.equal(inheritStoredDialogueRelease(legacy,{...historical,courseSessionId:'clarity_day_2'}),legacy)
 assert.equal(inheritStoredDialogueRelease(revised,historical),revised)
 assert.equal(inheritStoredDialogueRelease(legacy,historical).dialogueRelease,historical.dialogueRelease)
 const final=normalizeMyCoachProtocol(historical)
 assert.equal(final.dialogueRelease,historical.dialogueRelease)
 assert.ok(sameMyCoachProtocol(final,normalizeMyCoachProtocol(final)))
 assert.equal(sameMyCoachProtocol(final,normalizeMyCoachProtocol(revised)),false)
 assert.throws(()=>read({...protocol,dialogueRelease:'typo'}),/INVALID/)
 assert.throws(()=>read({...protocol,dialogueRelease:null}),/INVALID/)
 assert.throws(()=>read({...protocol,courseSessionId:'goal_result',dialogueRelease:ACTIVE_CLARITY_DIALOGUE_RELEASE}),/INVALID/)
})
test('explicit course marker cannot conflict with the enclosing draft',()=>{
 const proto={id:'11111111-1111-4111-8111-111111111111',personaId:'mira',locale:'ru',startedAt:'2026-11-25T12:00:00.000Z',completedAt:'2026-11-25T12:00:01.000Z',turnLayout:'chronological',turns:[{role:'user',content:'Да'}]}
 const legacy=normalizeMyCoachDraft({courseSessionId:'introductory',protocol:proto})
 assert.equal(legacy.courseSessionId,'introductory')
 assert.equal(legacy.protocol.courseSessionId,undefined)
 assert.equal(normalizeMyCoachDraft({courseSessionId:'introductory',protocol:{...proto,courseSessionId:'introductory'}}).protocol.courseSessionId,'introductory')
 assert.throws(()=>normalizeMyCoachDraft({courseSessionId:'introductory',protocol:{...proto,courseSessionId:'life_direction'}}),/MY_COACH_DRAFT_INVALID/)
})


import {coachDraftListSummary,draftTranscriptPrefix,coachDraftMatchesResume,coachDraftDurationExtends,coachDraftMinuteLabel} from '../lib/personal-coaching/protocol-draft.mjs'
import {CLARITY_DAY_ONE_VERSION} from '../lib/coaching/clarity-day-one-scenario.mjs'
test('greeting list summary never returns a transcript or private profile',()=>{
 const item={id:'draft',revision:3,updatedAt:'2026-11-25T12:00:00Z',courseSessionId:'introductory',protocol:{personaId:'mira',locale:'ru',startedAt:'2026-11-25T11:50:00Z',turns:[{role:'user',content:'private text'}],opening:{name:'private name'}}}
 assert.deepEqual(coachDraftListSummary(item),{id:'draft',revision:3,updatedAt:item.updatedAt,courseSessionId:'introductory',personaId:'mira',locale:'ru',startedAt:'2026-11-25T11:50:00Z',turnCount:1,durationSeconds:null,privateHandoff:true,activeCoachId:'mira'})
 assert.doesNotMatch(JSON.stringify(coachDraftListSummary(item)),/private text|private name/)
 const route=readFileSync(new URL('../app/api/app/my-coach/draft/route.js',import.meta.url),'utf8')
 const store=readFileSync(new URL('../lib/app/my-coach-protocol-drafts.js',import.meta.url),'utf8')
 const ui=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 assert.ok(route.includes("view:params.get('view')"))
 assert.ok(store.includes("view==='summary'?selected.map(item=>coachDraftListSummary(item,clock,bindings.get(item.id.toLowerCase()))):await Promise.all(selected"))
 // Normal resume remains persona-scoped; a course query is explicitly
 // constrained by both coach and course on the owner-scoped server page.
 assert.ok(ui.includes("new URLSearchParams({view:'summary',personaId,...(clarityDay?{courseSessionId:clarityCourseId(clarityDay)}:{}),...(courseRunId?{courseRunId}:{}),...(cursor||{})})"))
  assert.ok(route.includes("courseRunId:params.get('courseRunId')"))
  assert.ok(ui.includes('(!courseRunId||row.courseRunId===courseRunId)'))
  assert.ok(store.includes('!clarityResumeMatches(bindings.get(item.id.toLowerCase()),courseRunId)'))
 assert.ok(ui.includes("new URLSearchParams({view:'summary',...(cursor||{})})"))
 assert.ok(route.includes("courseSessionId:params.get('courseSessionId')"))
 assert.ok(store.includes("coachDraftMatchesResume(item,personaId,courseSessionId)"))
 assert.ok(store.includes("!clarityCourseDay(courseSessionId)"))
 assert.ok(ui.includes("row?.personaId===personaId||(clarityDay&&(row?.crossCoach===true||row?.relayHandoff===true))"))
 assert.ok(ui.includes("row.courseSessionId===clarityCourseId(clarityDay)"))
 assert.ok(ui.includes("headers:{'X-HH-Account-ID':owner}"))
 assert.ok(route.includes("auth.verified()"))
 assert.ok(route.includes("request.headers.get('x-hh-account-id')!==actor.id"))
 assert.ok(store.includes("where account_id=$1 and state='active'"))
 assert.ok(ui.includes("action:'resume',id:item.id,revision:item.revision,confirmed:true"))
})
test('checkpoint cannot erase a known interruption but may append an answer or record a new interruption',()=>{
 const a={id:'draft',personaId:'mira',startedAt:'start',turns:[{role:'user',content:'Question'},{role:'assistant',content:'Reply',interrupted:true}]}
 const b={...a,turns:[a.turns[0],{role:'assistant',content:'Reply'}]}
 assert.equal(draftTranscriptPrefix(a,b),false)
 assert.equal(draftTranscriptPrefix(b,a),true)
 assert.equal(draftTranscriptPrefix(a,{...a,turns:[...a.turns,{role:'user',content:'Next'}]}),true)
})

test('cross-coach greeting metadata excludes ledger and transcript, and safety-paused drafts cannot hand off',()=>{
 const item={id:'draft',revision:4,updatedAt:'2026-11-26T12:00:00Z',courseSessionId:'clarity_day_1',protocol:{personaId:'mira',locale:'ru',turns:[{role:'user',content:'private text'}],opening:{name:'private name'}},courseGate:{scenarioVersion:CLARITY_DAY_ONE_VERSION,activeCoachId:'genie',paused:false,gate:{private:'secret'},review:{private:'secret'}}}
 const common={id:item.id,revision:item.revision,updatedAt:item.updatedAt,courseSessionId:item.courseSessionId,personaId:'mira',locale:'ru',turnCount:1}
 assert.deepEqual(coachDraftListSummary(item),{...common,crossCoach:true,activeCoachId:'genie'})
 assert.deepEqual(coachDraftListSummary({...item,courseGate:{...item.courseGate,paused:true}}),common)
 assert.deepEqual(coachDraftListSummary({...item,courseGate:{...item.courseGate,scenarioVersion:'legacy'}}),common)
 assert.ok(!JSON.stringify(coachDraftListSummary(item)).includes('secret'))
 assert.ok(!JSON.stringify(coachDraftListSummary(item)).includes('private'))
})

test('course resume discovery is exact-course and permits cross-coach for eligible persisted Clarity gates',()=>{
 const item={courseSessionId:'clarity_day_1',protocol:{personaId:'mira'},courseGate:{scenarioVersion:CLARITY_DAY_ONE_VERSION,paused:false}}
 assert.equal(coachDraftMatchesResume(item,'mira'),true)
 assert.equal(coachDraftMatchesResume(item,'genie'),false)
 assert.equal(coachDraftMatchesResume(item,'genie','clarity_day_1'),true)
 assert.equal(coachDraftMatchesResume(item,'mira','clarity_day_2'),false)
 assert.equal(coachDraftMatchesResume(item,'genie','clarity_day_2'),false)
 assert.equal(coachDraftMatchesResume(item,'mira','introductory'),false)
 assert.equal(coachDraftMatchesResume({...item,courseGate:null},'genie','clarity_day_1'),false)
 assert.equal(coachDraftMatchesResume({...item,courseGate:{...item.courseGate,paused:true}},'genie','clarity_day_1'),false)
 assert.equal(coachDraftMatchesResume({...item,courseGate:{...item.courseGate,scenarioVersion:'legacy'}},'genie','clarity_day_1'),false)
 assert.equal(coachDraftMatchesResume({...item,courseSessionId:'clarity_day_2'},'genie','clarity_day_2'),false)
 assert.equal(coachDraftMatchesResume({...item,courseSessionId:'clarity_day_2'},'mira','clarity_day_2'),true)
 for(const day of ['clarity_day_2','clarity_day_3']){
  const draft={...item,courseSessionId:day,courseGate:{paused:false}}
  assert.equal(coachDraftMatchesResume(draft,'genie',day),true)
  assert.equal(coachDraftMatchesResume({...draft,courseGate:{paused:true}},'genie',day),false)
  assert.equal(coachDraftMatchesResume({...draft,courseGate:null},'genie',day),false)
  assert.equal(coachDraftListSummary({...draft,protocol:{...draft.protocol,turns:[]}}).crossCoach,true)
 }
})

test('Clarity resume does not promote a browser duration into verified minutes',()=>{
 const item={id:'draft',courseSessionId:'clarity_day_1',protocol:{id:'11111111-1111-4111-8111-111111111111',personaId:'mira',locale:'ru',turns:[],durationSeconds:1199}}
 const summary=coachDraftListSummary(item)
 assert.equal(summary.clarityTime,undefined)
 assert.equal(summary.durationSeconds,undefined)
 const ui=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const store=readFileSync(new URL('../lib/app/my-coach-protocol-drafts.js',import.meta.url),'utf8')
 assert.match(store,/clarityClockResumeTime\(clock,day,value\.protocol\.id\)/)
 assert.match(ui,/data-clarity-resume-time/)
 assert.match(ui,/sessionTimeUnknown=clarityTimeUnknown\|\|draftClockEligible/)
 assert.match(ui,/sessionTimeUnknown\?timeUnverifiedText/)
})


test('private draft archive preserves the locked server review and per-turn author',()=>{
 const store=readFileSync(new URL('../lib/app/my-coach-protocol-drafts.js',import.meta.url),'utf8')
 const archive=readFileSync(new URL('../components/app/my-coach-draft-archive.jsx',import.meta.url),'utf8')
 const profile=readFileSync(new URL('../components/app/my-coaching-plan.jsx',import.meta.url),'utf8')
 assert.ok(store.includes('courseGateArchive:{review:courseGate.review||null'))
 assert.ok(archive.includes('lockedGate?lockedGate.review:courseFieldReview'))
 assert.ok(archive.includes('lockedGate&&opening?{opening}'))
 assert.ok(archive.includes('disabled={busy||Boolean(lockedGate)}'))
 const transcript=readFileSync(new URL('../components/app/coach-archive-transcript.jsx',import.meta.url),'utf8')
 assert.ok(archive.includes('<CoachArchiveTranscript protocol={p} locale={lang} you={t.you} coach={t.coach}/>'))
 assert.ok(profile.includes('<CoachArchiveTranscript protocol={protocol}'))
 assert.ok(profile.includes('coach={protocolCopy[lang].coach}'))
 assert.ok(transcript.includes("row.turn.role==='user'?you:row.turn.authorPersonaId||coach"))
 assert.ok(transcript.includes('speechTranscriptDisplayRows(protocol)'))
})

test('time-only progress is persisted, timestamps alone are deduplicated, revisions continue',async()=>{
 const calls=[],queue=createCoachDraftQueue(async(revision,value)=>{calls.push([revision,value.protocol.durationSeconds]);return {saved:true,id:value.protocol.id,revision}},()=>{},4)
 const draft=n=>({courseSessionId:'introductory',protocol:{id:'test',durationSeconds:n,turns:[{role:'user',content:'saved'}]}})
 queue.offer(draft(420));assert.equal(await queue.flush(),5)
 queue.offer({...draft(420),protocol:{...draft(420).protocol,completedAt:'later'}});assert.equal(await queue.flush(),5)
 queue.offer(draft(451));assert.equal(await queue.flush(),6)
 assert.deepEqual(calls,[[5,420],[6,451]])
})
test('duration never decreases and unknown old time is not fabricated',()=>{
 assert.equal(coachDraftDurationExtends({durationSeconds:420},{durationSeconds:419}),false)
 assert.equal(coachDraftDurationExtends({durationSeconds:420},{durationSeconds:null}),false)
 assert.equal(coachDraftDurationExtends({durationSeconds:null},{durationSeconds:0}),true)
 assert.equal(coachDraftDurationExtends({durationSeconds:420},{durationSeconds:420}),true)
 assert.equal(coachDraftDurationExtends({durationSeconds:420},{durationSeconds:451}),true)
 assert.equal(coachDraftMinuteLabel(451,'ru'),'07:31 пройдено')
 assert.equal(coachDraftMinuteLabel(451,'ru',true),'07:31 / 20:00 пройдено')
 assert.equal(coachDraftMinuteLabel(null,'ru'),'Время не записано')
})
test('explicit continuation after private restore freezes the active clock and keeps provider locks',()=>{
 const ui=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const gate=readFileSync(new URL('../components/my-coach-greeting-gate.jsx',import.meta.url),'utf8')
 assert.ok(ui.includes('setResumePending(true);setPaused(true)'))
 assert.ok(ui.includes('!resumePending&&document.visibilityState'))
 assert.match(ui,/setResumePending\(false\);setPaused\(false\)\s+if\(!restoredRelay&&!restoredStandardVoice\)toggleComposer\(\)/)
 assert.ok(ui.includes('window.setInterval(heartbeat,30000)'))
 assert.ok(ui.includes('data-coach-resume-minutes'))
 assert.doesNotMatch(gate,/Начать заново|window\.confirm/)
 assert.ok(gate.includes('onResumeSession(entry.item)'))
 assert.ok(gate.indexOf("if(entry.kind!=='new')")<gate.indexOf('onStart?.({kind,courseSessionId:id'))
 assert.ok(ui.includes('onResumeSession={restorePrivateDraft}'))
})


test('chronological draft recovery preserves an early name without inventing consent or a previous topic',()=>{
 const turns=[
  {role:'assistant',content:'Как мне вас называть?'},
  {role:'user',content:'Alex'},
  {role:'assistant',content:'Хотите сегодня провести со мной коучинговую сессию?'},
  {role:'user',content:'Да, давайте начнём.'}
 ]
 const opening=coachOpeningProtocolSnapshot(coachOpeningProgress({turns,locale:'ru',personaId:'mira'}))
 assert.equal(opening.name,'Alex')
 assert.equal(opening.checkmarks.invitation,true)
 assert.equal(opening.completed,false)
 const recovered=recoverPrivateOpeningScope({turns,opening,locale:'ru',personaId:'mira'})
 assert.equal(recovered.matched,true)
 assert.equal(recovered.allowPrior,false)
 assert.deepEqual(coachOpeningProtocolSnapshot(coachOpeningProgress({turns,locale:'ru',personaId:'mira',...recovered})),opening)
 const damaged=turns.map((row,index)=>index===0?{...row,interrupted:true}:row)
 assert.equal(recoverPrivateOpeningScope({turns:damaged,opening,locale:'ru',personaId:'mira'}).matched,false)
})

test('a bound but unstarted course cannot inherit the legacy clock',()=>{
 const item={id:'draft',courseSessionId:'clarity_day_1',protocol:{id:'11111111-1111-4111-8111-111111111111',personaId:'mira',locale:'en',turns:[]}}
 const binding={courseRunId:'22222222-2222-4222-8222-222222222222',courseOrdinal:2,day:1,clarityTime:null}
 const result=coachDraftListSummary(item,null,binding)
 assert.equal(result.courseRunId,binding.courseRunId)
 assert.equal(result.courseOrdinal,2)
 assert.equal(result.clarityTime,undefined)
 const ui=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 assert.ok(ui.includes('(result.courseRunId||null)!==(item.courseRunId||null)'))
 assert.ok(ui.includes('!coachDraftReceiptMatches(item,restored,personaId,approvedHandoff,result.continuity)'))
})


import {deriveCoachDraftReview,processCoachDraftReview,currentCoachDraftReview,carryAcknowledgedCoachReview,coachDraftReviewExtends} from '../lib/personal-coaching/protocol-draft.mjs'
import {coachCourseProtocolSchema} from '../lib/coaching/coach-course-protocol-schema.mjs'
import {checkpointConfirmation} from '../lib/coaching/coach-course-question-binding.mjs'
test('unfinished thematic draft recovers verified answers without erasing them on a later interrupted question',()=>{
 const scope={locale:'en',personaId:'mira',allowPrior:true,priorSession:{name:'Mary',topic:'Work'}}
 const messages=['Yes','Correct','Continue','goal','I feel calm','Yes']
 const opening=coachOpeningProtocolSnapshot(coachOpeningProgress({...scope,turns:messages}))
 assert.equal(opening.completed,true)
 const course='life_direction',question=coachCourseProtocolSchema(course,'en').checkpoints.find(f=>f.id==='situation').question
 const answer='I am looking for stable income'
 const history=messages.flatMap(content=>[{role:'user',content},{role:'assistant',content:'next'}])
 const confirmed=[{role:'assistant',content:question},{role:'user',content:answer},{role:'assistant',content:checkpointConfirmation(question,answer,'en')},{role:'user',content:'Yes'},{role:'assistant',content:'Next'}]
 const protocol={locale:'en',personaId:'mira',opening,turns:[...history,...confirmed,{role:'assistant',content:question},{role:'user',content:'A different answer',unanswered:true}]}
 const review=deriveCoachDraftReview(protocol,course)
 assert.equal(review.events.length,1)
 assert.equal(review.events[0].quote,answer)
 assert.equal(review.events[0].fieldId,'situation')
 assert.equal(deriveCoachDraftReview({...protocol,turns:[...history,...confirmed.slice(0,2)]},course),null)
 assert.equal(deriveCoachDraftReview({...protocol,opening:{...opening,completed:false}},course),null)
 assert.equal(deriveCoachDraftReview(protocol,'clarity_day_1'),null)
 const store=readFileSync(new URL('../lib/app/my-coach-protocol-drafts.js',import.meta.url),'utf8')
 const ui=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const archive=readFileSync(new URL('../components/app/my-coach-draft-archive.jsx',import.meta.url),'utf8')
 const initialWrite=store.slice(store.indexOf(' const initialCheckpoint=entryRecoverySessionId'),store.indexOf(' const logicalTime=coachDraftLogicalTime(acknowledged,template)'))
 assert.match(initialWrite,/persistedPayload=initialCheckpoint\s+await db\.query\("insert into app_private\.my_coach_protocol_drafts/)
 assert.match(initialWrite,/seal\(persistedPayload,context\(actor,id\),config\)/)
 assert.match(initialWrite,/const acknowledged=await readVerifiedCoachDraft\(db,actor,config,id,input\.revision,persistedPayload\)/)
 assert.ok(ui.includes('result.draft.draftCourseReview'))
 assert.ok(archive.includes('useState(item.draftCourseReview||null)'))
})


test('chronological draft recovery preserves an early name without inventing consent or a previous topic',()=>{
 const turns=[
  {role:'assistant',content:'Как мне вас называть?'},
  {role:'user',content:'Alex'},
  {role:'assistant',content:'Хотите сегодня провести со мной коучинговую сессию?'},
  {role:'user',content:'Да, давайте начнём.'}
 ]
 const opening=coachOpeningProtocolSnapshot(coachOpeningProgress({turns,locale:'ru',personaId:'mira'}))
 assert.equal(opening.name,'Alex')
 assert.equal(opening.checkmarks.invitation,true)
 assert.equal(opening.completed,false)
 const recovered=recoverPrivateOpeningScope({turns,opening,locale:'ru',personaId:'mira'})
 assert.equal(recovered.matched,true)
 assert.equal(recovered.allowPrior,false)
 assert.deepEqual(coachOpeningProtocolSnapshot(coachOpeningProgress({turns,locale:'ru',personaId:'mira',...recovered})),opening)
 const damaged=turns.map((row,index)=>index===0?{...row,interrupted:true}:row)
 assert.equal(recoverPrivateOpeningScope({turns:damaged,opening,locale:'ru',personaId:'mira'}).matched,false)
})

test('ordinary private drafts can move to a different coach without changing archive origin or prior authors',async()=>{
 const domain=await import('../lib/personal-coaching/protocol-draft.mjs')
 const original={courseSessionId:'life_direction',protocol:{id:'id',personaId:'mira',startedAt:'start',
  turns:[{role:'assistant',content:'Original reply',coachId:'mira'}]}}
 assert.equal(domain.coachDraftListSummary(original).privateHandoff,true)
 const transferred={...original,privateCoachId:'harry'}
 assert.equal(domain.coachDraftListSummary(transferred).activeCoachId,'harry')
 const next={...original.protocol,turns:[...original.protocol.turns,
  {role:'user',content:'Continue'},{role:'assistant',content:'Follow-up',coachId:'harry'}]}
 assert.equal(domain.coachPrivateHandoffExtends(transferred,next),true)
 assert.equal(domain.coachPrivateHandoffExtends(transferred,{...next,turns:[...next.turns.slice(0,-1),{...next.turns.at(-1),coachId:'mira'}]}),false)
 assert.equal(domain.draftTranscriptPrefix(original.protocol,{...next,personaId:'harry'}),false)
 assert.equal(domain.coachDraftListSummary({...original,courseSessionId:'clarity_day_1'}).privateHandoff,undefined)
})

test('thematic non-Clarity gates hand off through the existing server continuation action',async()=>{
 const {coachCourseHandoffEligible}=await import('../lib/coaching/coach-course-continuity.mjs')
 assert.equal(coachCourseHandoffEligible('life_direction',{gate:{courseSessionId:'life_direction'}}),true)
 assert.equal(coachCourseHandoffEligible('life_direction',{gate:{courseSessionId:'other'}}),false)
 assert.equal(coachCourseHandoffEligible('life_direction',{gate:{courseSessionId:'life_direction'},paused:true}),false)
})

test('a verified ordinary draft retains text history without an automatic non-Free voice loop',()=>{
 const ui=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const voice=readFileSync(new URL('../components/my-coach-speech-loop.jsx',import.meta.url),'utf8')
 assert.match(ui,/const ordinaryVoice=Boolean\(approvedHandoff&&item\.privateHandoff&&!isClarity&&!thematic&&!structured&&!recovered\.privateProfileV3Requested&&\s*!p\.profileCheckin&&!coachProfileArchiveEnvelope\(p\)&&!boundary\?\.profileTrack\)/)
 assert.match(ui,/setRestoredPrivateVoice\(ordinaryVoice\)/)
 assert.match(ui,/privateTextOnly&&!privateResumeVoice\?<span data-coach-private-text-resume/)
 assert.doesNotMatch(ui,/<MyCoachSpeechLoop\b/)
 assert.match(ui,/data-coach-free-live-unavailable role="status"/)
 assert.match(ui,/liveVoiceSelected&&liveVoiceReady\?<MyCoachGeminiLive/)
 assert.match(ui,/if\(privateTextOnly&&voiceTurn&&!privateResumeVoice\)return null/)
 assert.ok(ui.includes('if(restoredDraft&&!restoredGeminiChatAuthorized)forceLocal=true'))
 assert.ok(ui.includes("const restoredGeminiChatAuthorized=writtenChatEntry&&restoredWrittenChat&&restoredDraft&&coachEngine==='gemini_paid'&&geminiEngineReady&&!freshPrivateProfile&&!courseGate&&!profileV3"))
 assert.ok(ui.includes("setRestoredWrittenChat(Boolean(writtenChatEntry&&ordinaryVoice&&item.id===exactChannelDraftId&&recovered.courseSessionId===INTRODUCTORY_COACH_SESSION_ID&&(item.activeCoachId||item.personaId)===personaId))"))
 assert.ok(ui.includes('if(restoredDraft&&!restoredGeminiChatAuthorized)forceLocal=true'))
 assert.ok(ui.includes("const restoredGeminiChatAuthorized=writtenChatEntry&&restoredWrittenChat&&restoredDraft&&coachEngine==='gemini_paid'&&geminiEngineReady&&!freshPrivateProfile&&!courseGate&&!profileV3"))
 assert.ok(ui.includes("setRestoredWrittenChat(Boolean(writtenChatEntry&&ordinaryVoice&&item.id===exactChannelDraftId&&recovered.courseSessionId===INTRODUCTORY_COACH_SESSION_ID&&(item.activeCoachId||item.personaId)===personaId))"))
 assert.match(voice,/function beginVoiceBargeMonitor\(generation\)\{[^]*?if\(privateResume\)return/)
 assert.match(voice,/if\(privateResume\)return startPrivateResume\(\)/)
 assert.match(voice,/if\(privateResume\)\{startPrivateResume\(\);return\}/)
 const start=voice.slice(voice.indexOf('function startPrivateResume('),voice.indexOf('useImperativeHandle('))
 assert.match(start,/startListening\(\)/)
 assert.doesNotMatch(start,/sessionStartRef|speakCoachReply|fetch\(/)
 const reply=voice.slice(voice.indexOf('async function speakCoachReply('),voice.indexOf('function toggle('))
 assert.ok(reply.indexOf('if(privateResume)')<reply.indexOf("fetch('/api/app/my-coach/voice/synthesize'"))
 assert.match(reply,/if\(privateResume\)\{\s*if\(\['safety','boundary'\]\.includes\(result.mode\)\|\|!playDeviceFallback\(true\)\)afterSpeech\(\)\s*return/)
 assert.match(ui,/data-coach-dock-video[\s\S]*?setViewExpanded/)
})

test('private microphone startup respects user action and never replays the archived introduction',()=>{
 const voice=readFileSync(new URL('../components/my-coach-speech-loop.jsx',import.meta.url),'utf8')
 const start=voice.slice(voice.indexOf('function startPrivateResume('),voice.indexOf('useImperativeHandle('))
 function run({active=false,enabled=true,canStart=true,visible=true,supported=true,ios=false}={}){
  const calls=[],activeRef={current:active},introStartedRef={current:false},generationRef={current:7},audioContextRef={current:null}
  const handler=new Function('activeRef','introStartedRef','generationRef','audioContextRef','enabled','canStart','document','window','supported','t',
   'setNotice','refreshCoachIos27PlaybackRoute','shouldUseCoachingWebAudio','unlockCoachingAudioContext','ios27NeedsSpeechRecovery','primeMicrophonePermission','startListening',
   start+';return startPrivateResume')(
   activeRef,introStartedRef,generationRef,audioContextRef,enabled,canStart,{visibilityState:visible?'visible':'hidden'},{navigator:{}},supported,{unsupported:'unsupported'},
   value=>calls.push(value),()=>calls.push('route'),()=>true,()=>{calls.push('unlock');return {}},()=>ios,()=>calls.push('prime'),()=>calls.push('listen'))
  return {handler,calls,activeRef,introStartedRef,generationRef}
 }
 for(const flags of [{visible:false},{canStart:false},{enabled:false},{active:true},{supported:false}]){
  const state=run(flags)
  assert.equal(state.handler(),false)
  assert.ok(!state.calls.includes('listen'))
  assert.equal(state.generationRef.current,7)
 }
 for(const ios of [true,false]){
  const state=run({ios})
  assert.deepEqual(state.calls,[])
  assert.equal(state.handler(),true)
  assert.equal(state.handler(),false)
  assert.deepEqual(state.calls,ios?['route','unlock','listen']:['route','unlock','prime','listen'])
  assert.equal(state.introStartedRef.current,true)
  assert.equal(state.generationRef.current,8)
 }
})


test('archive promotion requires exact server receipt and ignores stale account generations',async()=>{
 const source=readFileSync(new URL('../components/app/my-coach-draft-archive.jsx',import.meta.url),'utf8')
 const start=source.indexOf(' async function action(item,reviewed){')
 const end=source.indexOf(' const items=state.owner===accountId',start)
 assert.ok(start>=0&&end>start)
 async function run({response,changeGeneration=false,changeOwner=false,reviewed=true}){
  const generation={current:0},ownerRef={current:'owner'},accountId='owner',state={owner:'owner',items:[{id:'protocol'}]},events=[]
  const handler=new Function('busy','accountId','state','generation','ownerRef','setBusy','setError','setNotice','fetch','setState','onReviewed','t','lang',source.slice(start,end)+';return action')(
   false,accountId,state,generation,ownerRef,x=>events.push(['busy',x]),x=>events.push(['error',x]),x=>events.push(['notice',x]),
   async()=>({ok:response.status===200,status:response.status,json:async()=>{if(changeGeneration)generation.current++;if(changeOwner)ownerRef.current='another';return response.body}}),
   fn=>events.push(['items',fn(state).items.length]),()=>events.push(['reviewed']),{saved:'confirmed'},'en')
  await handler({id:'protocol',revision:3},reviewed?{id:'protocol'}:null)
  return events
 }
 assert.deepEqual((await run({response:{status:200,body:{saved:true,id:'protocol'}}})).filter(e=>e[0]==='items'||e[0]==='reviewed'),[['items',0],['reviewed']])
 for(const body of [{saved:true,id:'wrong'},{saved:true},{saved:false,id:'protocol'}]){
  const events=await run({response:{status:200,body}})
  assert.ok(events.some(e=>e[0]==='error'&&e[1]===true));assert.ok(!events.some(e=>e[0]==='items'||e[0]==='reviewed'))
 }
 for(const flags of [{changeGeneration:true},{changeOwner:true}]){
  const events=await run({...flags,response:{status:200,body:{saved:true,id:'protocol'}}})
  assert.ok(!events.some(e=>e[0]==='items'||e[0]==='reviewed'||(e[0]==='busy'&&e[1]===false)))
 }
 const open=await run({response:{status:409,body:{error:'CLARITY_SESSION_STILL_OPEN'}}})
 assert.ok(open.some(e=>e[0]==='notice'&&e[1].includes('final report is not yet confirmed')))
 assert.ok(!open.some(e=>e[0]==='items'||e[0]==='reviewed'))
 const deleted=await run({reviewed:false,response:{status:200,body:{deleted:true,id:'protocol'}}})
 assert.ok(deleted.some(e=>e[0]==='items'&&e[1]===0));assert.ok(!deleted.some(e=>e[0]==='reviewed'))
})

test('Play can confirm an owner-bound voice resume while the timer waits for a real connection',()=>{
 const ui=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const live=readFileSync(new URL('../components/my-coach-gemini-live.jsx',import.meta.url),'utf8')
 const controls=ui.slice(ui.indexOf('  const reviewVoiceStart='),ui.indexOf('  const speechReviewAvailable='))
 const canStart=ui.match(/enabled=\{liveVoiceReady\} canStart=\{([^}]+)\}/)[1]
 const inputs={acquaintanceEntry:null,resumePending:true,protocolOwnerReady:true,privateResumeVoice:true,restoredRelay:false,
  earlyExit:null,protocolOpen:false,protocolSaved:false,protocolSaveLocked:false,clarityTimeLimit:{current:false},
  paused:true,nameCorrectionRef:{current:null},courseUnavailable:false,gateConflict:false,visibleClarityBatch:null,courseGateRequired:false,busy:false,coachProfileOpen:false,replaying:false,liveVoiceReady:true}
 const play=overrides=>{const data={...inputs,...overrides};return Function(...Object.keys(data),controls+';return '+canStart)(...Object.values(data))}
 assert.equal(play({}),true)
 assert.equal(play({privateResumeVoice:false,restoredRelay:true}),true)
 for(const guard of [{protocolOwnerReady:false},{resumePending:false},{privateResumeVoice:false},{protocolOpen:true},{protocolSaved:true},
  {protocolSaveLocked:true},{earlyExit:{}},{clarityTimeLimit:{current:true}},{courseUnavailable:true},{gateConflict:true},{visibleClarityBatch:{}},{courseGateRequired:true},{busy:true},{coachProfileOpen:true},{liveVoiceReady:false}])
  assert.equal(play(guard),false,JSON.stringify(guard))
 const restore=ui.slice(ui.indexOf('  async function restorePrivateDraft('),ui.indexOf('  function beginRestoredConversation('))
 assert.doesNotMatch(restore,/startSession\?\.|getUserMedia|live-token/)
 assert.match(restore,/setResumePending\(true\);setPaused\(true\)/)
 assert.match(ui,/onSessionStart=\{\(\)=>\{\s*tarotLivePromptRef\.current=null\s*if\(reviewVoiceStart\)\{setResumePending\(false\);setPaused\(false\)\}/)
 assert.match(live,/if\(frame\.setupComplete\)[\s\S]*?propsRef\.current\.onSessionStart\?\.\(\)/)
 assert.match(live,/ack\.status==='active'[\s\S]*?propsRef\.current\.onSessionStart\?\.\(\)/)
 assert.match(ui,/localRecoveryTurns=\{restoredDraft\?\[\]:standardModule\?\[\]/)
 const freeVoice=ui.slice(ui.indexOf('<MyCoachGeminiLive ref='),ui.indexOf('/>:<span data-coach-free-live-unavailable'))
 assert.ok(freeVoice.includes('localRecoveryTurns='))
 assert.doesNotMatch(freeVoice,/\b(?:openingPrior|clarityOpeningMemoryStageToken|liveContextAccess)=/)
 assert.match(live,/continuing:p\.restoredConversation\|\|recovery\.continuing/)
 assert.match(live,/r\.continuing\?geminiLiveContinueMessage\(\):geminiLiveStartMessage\(\)/)
})

test('coach handoff selects an allowed active method while keeping the original protocol method',()=>{
 const source=readFileSync('components/my-coach-live-dialogue.jsx','utf8')
 assert.match(source,/restoredMethod\.current=p\.methodId/)
 assert.match(source,/methodId:resumedMethod,methodSessionId:/)
 assert.match(source,/methodId:restoredMethod\.current\|\|visibleMethodId/)
 assert.match(source,/methodId:locked\?\.methodId\|\|restoredMethod\.current\|\|visibleMethodId/)
})

test('ordinary S00 restores one exact unanswered question from the saved coach turn',async()=>{
 const {coachDraftPendingQuestion:pending}=await import('../lib/personal-coaching/protocol-draft.mjs')
 assert.equal(typeof pending,'function')
 for(const [locale,line,question] of [
  ['en','You want more time. What would help you make room for it?','What would help you make room for it?'],
  ['ru','Вам важно время для себя. Что поможет его освободить?','Что поможет его освободить?'],
  ['es','Quieres más tiempo. ¿Qué te ayudaría a encontrarlo?','¿Qué te ayudaría a encontrarlo?'],
 ]){
  const last={role:'assistant',content:line}
  const protocol={locale,turns:[{role:'user',content:'Private client transcript'},last]}
  assert.equal(pending(protocol),question)
  assert.equal(pending({...protocol,turns:[...protocol.turns,{role:'user',content:'I have already answered.',unanswered:true}]}),null)
  for(const change of [{interrupted:true},{mode:'safety'},{mode:'boundary'},{privateGreetingPrefix:true},{requestedSavedContext:true}]){
   assert.equal(pending({...protocol,turns:[{...last,...change}]}),null)
  }
 }
 for(const content of ['Why? What now?','Are you ready? Take your time.','Could you answer this: “What do you want?”','What '+('x'.repeat(800))+'?']){
  assert.equal(pending({locale:'en',turns:[{role:'assistant',content}]}),null)
 }
})

test('omitted final course review preserves acknowledged answers and exact archive retries',()=>{
 const scope={locale:'en',personaId:'mira',allowPrior:true,priorSession:{name:'Mary',topic:'Work'}}
 const messages=['Yes','Correct','Continue','goal','I feel calm','Yes']
 const opening=coachOpeningProtocolSnapshot(coachOpeningProgress({...scope,turns:messages}))
 const course='life_direction',schema=coachCourseProtocolSchema(course,'en')
 const history=messages.flatMap(content=>[{role:'user',content},{role:'assistant',content:'next'}])
 const confirmed=(id,answer)=>{
  const q=schema.checkpoints.find(f=>f.id===id).question
  return [{role:'assistant',content:q},{role:'user',content:answer},{role:'assistant',content:checkpointConfirmation(q,answer,'en')},{role:'user',content:'Yes'},{role:'assistant',content:'Next'}]
 }
 const turns=[...history,...confirmed('situation','I am looking for stable income')]
 const time='2026-11-30T12:00:00.000Z'
 const p=normalizeMyCoachProtocol({id:'abcd1234-abcd-4321-8123-abcdef123456',courseSessionId:course,locale:'en',personaId:'mira',
  startedAt:time,completedAt:time,turnLayout:'chronological',opening,turns})
 const review=deriveCoachDraftReview(p,course)
 assert.equal(review.events.length,1)
 const draft={courseSessionId:course,protocol:p,draftCourseReview:review}
 const saved=carryAcknowledgedCoachReview(p,{draft})
 assert.deepEqual(saved.courseFieldReview,review)
 assert.deepEqual(carryAcknowledgedCoachReview(p,{existing:saved}),saved)
 // A second literal confirmation may append to the acknowledged review.
 const extended=normalizeMyCoachProtocol({...p,turns:[...p.turns,...confirmed('wishes','I want a flexible schedule')]})
 const complete=carryAcknowledgedCoachReview(extended,{draft})
 assert.equal(complete.courseFieldReview.events.length,2)
 assert.deepEqual(complete.courseFieldReview.events[0],review.events[0])
 assert.throws(()=>carryAcknowledgedCoachReview(extended,{existing:saved}),/MY_COACH_DRAFT_CONFLICT/)
 // Never alter an explicit review or substitute transcript data for a gate receipt.
 assert.equal(carryAcknowledgedCoachReview(saved,{draft}),saved)
 assert.equal(carryAcknowledgedCoachReview(p,{draft:{...draft,courseGate:{}}}),p)
 assert.equal(carryAcknowledgedCoachReview(p,{draft:{...draft,draftCourseReview:null}}),p)
 assert.equal(carryAcknowledgedCoachReview(p,{}),p)
 assert.throws(()=>carryAcknowledgedCoachReview({...p,id:'different'},{draft}),/MY_COACH_DRAFT_CONFLICT/)
 assert.throws(()=>carryAcknowledgedCoachReview({...p,courseSessionId:'introductory'},{draft}),/MY_COACH_DRAFT_CONFLICT/)
 assert.throws(()=>carryAcknowledgedCoachReview({...p,turns:p.turns.slice(0,-1)},{draft}),/MY_COACH_DRAFT_CONFLICT/)
 assert.throws(()=>carryAcknowledgedCoachReview(p,{draft:{...draft,draftCourseReview:{...review,events:[{...review.events[0],quote:'not acknowledged'}]}}}),/MY_COACH_DRAFT_CONFLICT/)
 const writer=readFileSync(new URL('../lib/app/personal-coaching.js',import.meta.url),'utf8')
 assert.ok(writer.indexOf('carryAcknowledgedCoachReview(protocol,{draft:old,existing,template})')<writer.indexOf('const draft=await assertCoachDraftReview(db,actor,config,protocol,input.draftRevision,template,row,readBindings)'))
})

test('ordinary checkpoints cannot drop or rewrite acknowledged protocol evidence',()=>{
 const prior={version:'review-v1',courseSessionId:'life_direction',events:[{fieldId:'situation',quote:'Literal answer',revision:1}]}
 assert.equal(coachDraftReviewExtends(null,null),true)
 assert.equal(coachDraftReviewExtends(prior,prior),true)
 assert.equal(coachDraftReviewExtends(prior,{...prior,events:[...prior.events,{fieldId:'wishes',quote:'New answer',revision:2}]}),true)
 for(const changed of [null,{...prior,events:[]},{...prior,version:'other'},{...prior,courseSessionId:'other'},
  {...prior,events:[{...prior.events[0],quote:'Changed'}]}])assert.equal(coachDraftReviewExtends(prior,changed),false)
})

function reviewProcessingFixture(){
 const courseSessionId='life_direction',locale='en',personaId='mira'
 const messages=['Yes','My name is Anna','New topic','I want to work on a goal','Calm','Yes']
 const opening=coachOpeningProtocolSnapshot(coachOpeningProgress({locale,personaId,turns:messages}))
 const schema=coachCourseProtocolSchema(courseSessionId,locale)
 const confirmed=(id,answer)=>{
  const question=schema.checkpoints.find(field=>field.id===id).question
  return [{role:'assistant',content:question},{role:'user',content:answer},
   {role:'assistant',content:checkpointConfirmation(question,answer,locale)},
   {role:'user',content:'Yes'},{role:'assistant',content:'Next'}]
 }
 const protocol={id:'abcd1234-abcd-4321-8123-abcdef123456',locale,personaId,courseSessionId,
  startedAt:'2026-12-09T12:00:00.000Z',completedAt:'2026-12-09T12:01:00.000Z',turnLayout:'chronological',opening,
  turns:[...messages.flatMap(content=>[{role:'user',content},{role:'assistant',content:'Next'}]),
   ...confirmed('situation','I am looking for stable income')]}
 return {value:{courseSessionId,protocol},confirmed}
}

test('raw draft survives a secondary review regression and is reprocessed on the next valid snapshot',()=>{
 const {value,confirmed}=reviewProcessingFixture()
 const first=processCoachDraftReview(value,undefined,{revision:1})
 assert.equal(first.draftCourseReview.events.length,1)
 assert.equal(first.draftReviewProcessing.state,'checked')
 const {opening,...withoutOpening}=value.protocol
 const raw={courseSessionId:value.courseSessionId,protocol:{...withoutOpening,
  turns:[...withoutOpening.turns,...confirmed('wishes','I want a flexible schedule')]}}
 const pending=processCoachDraftReview(raw,undefined,{previous:first,revision:2})
 assert.equal(pending.protocol,raw.protocol)
 assert.deepEqual(pending.protocol.turns,raw.protocol.turns)
 assert.equal(pending.draftCourseReview,first.draftCourseReview)
 assert.deepEqual(pending.draftReviewProcessing,{version:'hh-coach-draft-review-processing-v1',state:'pending',sourceRevision:2,
  sourceTurnCount:raw.protocol.turns.length,processedTurnCount:value.protocol.turns.length,reason:'acknowledged_review_changed'})
 assert.equal(currentCoachDraftReview(pending),null)
 assert.throws(()=>carryAcknowledgedCoachReview(raw.protocol,{draft:pending}),/MY_COACH_DRAFT_CONFLICT/)
 const repaired=processCoachDraftReview({...raw,protocol:{...raw.protocol,opening}},undefined,{previous:pending,revision:3})
 assert.equal(repaired.draftReviewProcessing.state,'checked')
 assert.equal(repaired.draftReviewProcessing.sourceRevision,3)
 assert.equal(repaired.draftReviewProcessing.processedTurnCount,raw.protocol.turns.length)
 assert.equal(repaired.draftCourseReview.events.length,2)
 assert.deepEqual(repaired.draftCourseReview.events[0],first.draftCourseReview.events[0])
 assert.deepEqual(currentCoachDraftReview(repaired),repaired.draftCourseReview)
})

test('review exceptions remain pending without changing the raw capture or certifying older evidence',()=>{
 const {value}=reviewProcessingFixture()
 const first=processCoachDraftReview(value,undefined,{revision:1})
 const template=new Proxy({}, {get(){throw Error('synthetic template parser unavailable')}})
 const pending=processCoachDraftReview({...value,revision:2},template,{previous:first})
 assert.equal(pending.protocol,value.protocol)
 assert.equal(pending.draftReviewProcessing.state,'pending')
 assert.equal(pending.draftReviewProcessing.reason,'review_unavailable')
 assert.equal(currentCoachDraftReview(pending,template),null)
 const retried=processCoachDraftReview(pending)
 assert.equal(retried.draftReviewProcessing.state,'checked')
 assert.equal(retried.draftReviewProcessing.sourceRevision,2)
 assert.deepEqual(retried.draftCourseReview,first.draftCourseReview)
})

test('read recovery re-derives a truthy older review instead of skipping later captured confirmations',()=>{
 const {value,confirmed}=reviewProcessingFixture()
 const first=processCoachDraftReview(value,undefined,{revision:1})
 const extended={...first,revision:2,protocol:{...value.protocol,turns:[...value.protocol.turns,
  ...confirmed('wishes','I want a flexible schedule')]}}
 assert.equal(extended.draftCourseReview.events.length,1)
 assert.equal(currentCoachDraftReview(extended).events.length,2)
 assert.equal(extended.draftCourseReview.events.length,1,'read projection must not mutate the stored source')
 const normalized=normalizeMyCoachDraft({...value,draftReviewProcessing:{state:'checked'},draftCourseReview:first.draftCourseReview})
 assert.equal(normalized.draftReviewProcessing,undefined)
 assert.equal(normalized.draftCourseReview,undefined,'posted processing metadata cannot become server evidence')
 for(const serverOwned of [{courseGate:{}},{profileDirectorV3:{}},{privateProfileV3Requested:true}]){
  const scope={...value,...serverOwned}
  assert.equal(processCoachDraftReview(scope),scope)
 }
})

test('uncertain recognized words remain raw and cannot become a confirmation after the assistant replies',()=>{
 const {value}=reviewProcessingFixture()
 for(const index of [13,15]){
  const protocol={...value.protocol,turns:value.protocol.turns.map((turn,i)=>i===index?{...turn,recognitionUncertain:true,unanswered:false}:turn)}
  const processed=processCoachDraftReview({...value,protocol},undefined,{revision:1})
  assert.equal(processed.protocol,protocol)
  assert.equal(processed.protocol.turns[index].unanswered,false,'raw capture is not rewritten')
  assert.equal(processed.draftCourseReview?.events?.length||0,0)
 }
})
