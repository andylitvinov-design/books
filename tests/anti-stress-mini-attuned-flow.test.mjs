import {test} from 'node:test'
import {createFreeTurnDirector,FREE_TURN_DIRECTOR_TOOL} from '../lib/coaching/free-coach-turn-director.mjs'
import {createExpressLivePracticeGate} from '../lib/coaching/express-live-practice-selection.mjs'
import {nextAttunedRelaxCue} from '../lib/coaching/native-relax-attuned-pacing.mjs'
import assert from 'node:assert/strict'
import {GUIDED_IMMERSION_EXISTING_COURSE_IDS as coaches,GUIDED_IMMERSION_RELEASE as edition} from '../lib/coaching/express-relax-guided-immersion.mjs'
import {attunedRestScenario,resolveAttunedRestPlan} from '../lib/coaching/express-relax-attuned-depth.mjs'
import {createNativeRehearsalCapture,nativeAttunedRelaxReviewSpec,nativeRuntimeScenarioSpec,nativeRehearsalJournalDraft,nativeDraftReviewCandidate} from '../lib/coaching/native-rehearsal-protocol.mjs'
import {createNativeReviewedAutosave,readNativeCheckpoint,nativeAutoSaveVerifiedProtocol} from '../lib/coaching/native-rehearsal-reviewed-save.mjs'
import {createNativeJournalSaver} from '../lib/coaching/native-journal-outbox.mjs'
import {readNativeProtocolDetails} from '../lib/coaching/native-protocol-page.mjs'
import {assertNativeJournalScenarioMarker,assertNativeJournalScopeUnchanged} from '../lib/coaching/native-journal-scope.mjs'
import {resolveExpressScenarioRelease,EXPRESS_EXECUTABLE_SCENARIO_RELEASE_IDS} from '../lib/coaching/express-scenario-releases.mjs'
import {submitAttunedRating} from '../lib/coaching/express-relax-private-rating.mjs'
import {createNativeCompletionGate,nativeCompletionCheckpoint} from '../lib/coaching/native-completion-consent.mjs'
import {buildMiniLiveSetup,miniLiveDirector} from '../lib/coaching/anti-stress-mini-live.mjs'
import {miniTemplate} from './helpers/anti-stress-mini-live.mjs'
import {expressRelaxCompletionTarget} from '../lib/coaching/express-relax-completion.mjs'
import {nativeRelaxDraftChoice} from '../lib/coaching/native-relax-capture-runtime.mjs'
import {recheckNativeDraftHistory,nativeDraftPresentation} from '../lib/coaching/native-draft-journal.mjs'
import {normalizeNativeDraft,renderNativeDraft} from '../lib/coaching/native-draft-contract.mjs'
import {nativeVerifiedEvidence} from '../lib/coaching/native-verified-promotion.mjs'
import {nativeRehearsalReviewedRow,nativeRehearsalStageRail} from '../lib/coaching/native-rehearsal-protocol.mjs'

const scopeFor=s=>({sessionId:crypto.randomUUID(),attemptId:crypto.randomUUID(),revision:1,locale:s.locale,coachId:s.id,releaseId:s.releaseId,readinessVerified:true})
const line=q=>[q.lead,q.question].filter(Boolean).join(' ')
function projection(s,id){
 const scope=scopeFor(s),rows=s.opening.map(({id:fieldId},i)=>({...scope,fieldId,sequence:i+1,verified:true,
  source:'human',finalHumanTurn:true,outcome:['answered','aligned','accepted',id==='rest'?'rest':'selected','skipped'][i],
  explicitConsent:i===2,explicitFocus:i===3,focusId:i===3?id:null}))
 return resolveAttunedRestPlan(scope,rows,[])
}

test('every compact branch budgets entrance, actual words, pauses, replies and return',()=>{
 for(const coach of coaches)for(const locale of ['ru','en','es']){
  const s=attunedRestScenario(coach,locale,'express')
  const scripts=new Set()
  for(const {id} of s.choices){
   const plan=projection(s,id),tag=[coach,locale,id].join('/')
   assert.ok(plan.plannedSlackMs>=10000,tag)
   const words=parts=>parts.join(' ').match(/[\p{L}\p{N}]+/gu).length
   const opening=words(s.opening.map(line)),c=plan.closure
   const closing=words([c.returnText,c.ratingInvitation,c.feedbackQuestion,c.finalStateQuestion,c.processFeedbackQuestion,c.finishQuestion])
   assert.ok(opening<=s.timing.openingTargetSeconds-20,tag+' contact')
   assert.ok(closing<=s.timing.closingReserveSeconds-12,tag+' return')
   assert.equal(plan.beats.length,10)
   const seconds=plan.beats.reduce((v,b)=>v+words([b.text])*60/plan.timing.voiceTargetWpm[1]+b.quietAfterMs/1000,0)
   assert.ok(seconds>=plan.timing.minPracticeSeconds,tag+' minimum unhurried delivery')
   assert.ok(plan.beats.every(b=>!/[?¿{}]/u.test(b.text)));assert.ok(words(plan.beats.map(b=>b.text))>=240,tag+' written guidance')
   const text=plan.beats.map(b=>b.text).join(' ')
   if(id!=='rest')assert.ok(text.includes(s.focusLines[id]))
   else assert.ok(Object.values(s.focusLines).every(x=>!text.includes(x)))
   assert.ok(!scripts.has(text),tag)
   scripts.add(text)
  }
 }
})

function attempt(coach='mira',locale='ru'){
 const s=attunedRestScenario(coach,locale,'express'),scope=scopeFor(s)
 const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{compactExpress:true,relaxPreferences:true,personaId:coach,scenarioReleaseId:edition})
 assert.deepEqual(spec,nativeAttunedRelaxReviewSpec(coach,locale,edition))
 assert.deepEqual(spec.stages.slice(0,5).map(x=>x.id),['contact','state','need','resource','baseline'])
 assert.deepEqual(spec.stages.slice(0,5).map(x=>x.label),spec.fields.slice(0,5).map(x=>x.label))
 assert.equal(spec.voicePlan.stages.at(-1).to,480)
 assert.equal(spec.voicePlan.minPracticeSeconds,s.timing.minPracticeSeconds)
 assert.equal(spec.voicePlan.targetPracticeSeconds,s.timing.targetPracticeSeconds)
 const cap=createNativeRehearsalCapture(scope.sessionId,spec,{attunedScope:scope})
 const gate=createNativeCompletionGate(locale,{deepRest:true}),p=cap.practicePacer
 let now=1000
 function observe(content,mic=false){
  const sample=cap.observe(content,now,{humanSpeech:mic})
  p.observe(content,now)
  return sample
 }
 function speak(text,{drain=true,audio=true,duration=10000}={}){
  if(audio){p.noteAudio();p.playbackStart(now)}
  now+=duration
  observe({outputTranscription:{text},turnComplete:true})
  if(audio&&drain)p.playbackEnd(now)
  gate.observe([{role:'coach',text}],{turnComplete:true,coachAudio:audio&&drain})
 }
 function say(text){
  now+=1000
  gate.observe([{role:'client',text}],{turnComplete:true})
  return observe({inputTranscription:{text,finished:true},turnComplete:true},true)
 }
 const step=(i,text)=>{speak(line(s.opening[i]));return say(text)}
 function start(choice=s.choices[0].label){
  assert.ok(cap.startCue())
  for(const [i,value] of [locale==='ru'?'немного устал':'a little tired',locale==='ru'?'мне подходит':'sounds good',locale==='ru'?'давайте':'let’s do it',choice].entries()){
   assert.ok(step(i,value),coach+' '+i+' '+value)
   assert.ok(cap.takeContinuation().realtimeInput.text.includes(line(s.opening[i+1])))
   assert.equal(cap.canPractice(),false)
  }
  speak(line(s.opening[4]))
  assert.ok(cap.assessmentCheckpoint())
 }
 function rate(value,controller={setTension:()=>true}){
  const assessment=cap.assessmentCheckpoint()
  assert.equal(submitAttunedRating({spec,snapshot:cap.snapshot(),assessment,when:assessment.when,value,skip:value===null,controller,onDecision:r=>cap.submitAssessmentDecision(r)}),true)
 }
 const pace=(seconds=400)=>p.nextCue(now,480-seconds,seconds)
 return {s,spec,scope,cap,p,gate,step,speak,say,start,rate,pace,now:()=>now,wait:ms=>{now+=ms}}
}

test('every admitted-language coach follows the actual selected branch and the complete feedback sequence',async()=>{
 for(const id of coaches)for(const locale of ['ru','en']){
  const ru=locale==='ru',yes=ru?'да':'yes'
  for(const choice of attunedRestScenario(id,locale,'express').choices){
   const {s,spec,scope,cap,gate,speak,say,start,rate,pace,wait}=attempt(id,locale)
   const plan=projection(s,choice.id),tag=[id,locale,choice.id].join('/')
   const entries=[]
   const saver=createNativeJournalSaver(null,'test',spec,{outbox:{async stage(scope,draft){return {scope,draft}}}})
   const makeController=target=>createNativeReviewedAutosave({sessionId:scope.sessionId,accountId:'test',spec,timezone:'UTC',
    localDay:'2026-12-13',stage:d=>saver.stage(d),save:async d=>{const entry={...d,revision:d.revision+1};target.push(entry);return entry}})
   const controller=makeController(entries)
   assert.ok(controller.setEntryCheck(cap.snapshot(),{action:'new',source:'automatic'}))
   assert.ok(await controller.flush())
   start(choice.label)
   assert.equal(pace(),null)
   const skip=choice.id==='rest'
   rate(skip?null:7,controller)
   assert.equal(cap.takeContinuation(),null)
   let remaining=390
   for(const b of plan.beats){
    if(b.id===plan.checkIn.afterBeat+1){
     assert.ok(pace(remaining)?.realtimeInput.text.includes(plan.checkIn.question),tag)
     assert.equal(pace(remaining),null)
     speak(plan.checkIn.question)
     assert.equal(pace(remaining),null)
     say(ru?'продолжим':'continue')
     assert.equal(cap.practiceCheckIn(),'continued')
     remaining-=10
    }
    const wire=pace(remaining)
    assert.deepEqual(Object.keys(wire),['realtimeInput'])
    assert.ok(wire.realtimeInput.text.endsWith(b.text),tag+' #'+b.id)
    assert.equal(pace(remaining),null)
    const duration=Math.ceil(b.text.match(/[\p{L}\p{N}]+/gu).length*60000/79)
    speak(b.text,{duration})
    wait(b.quietAfterMs-1)
    assert.equal(pace(remaining),null)
    wait(1);remaining-=(duration+b.quietAfterMs)/1000
   }
   const back=pace(remaining)
   assert.ok(back.realtimeInput.text.includes(s.closure.returnText))
   assert.equal(cap.currentCheckpoint(),'return')
   speak(s.closure.returnText)
   assert.ok(cap.takeContinuation().realtimeInput.text.includes(s.closure.ratingInvitation))
   speak(s.closure.ratingInvitation)
   rate(skip?null:0,controller)
   assert.deepEqual(cap.privateResult(),skip?{before:null,after:null,delta:null}:{before:7,after:0,delta:-7})
   for(const [q,a] of [[plan.closure.feedbackQuestion,ru?'без изменений':'no change'],[s.closure.finalStateQuestion,ru?'мне стало хуже':'I feel worse'],
    [s.closure.processFeedbackQuestion,ru?'мне хотелось бы медленнее':'slower please'],[s.closure.finishQuestion,yes]]){
    assert.ok(cap.takeContinuation()?.realtimeInput.text.includes(q),tag+' '+q)
    speak(q);assert.ok(say(a),a)
   }
   assert.equal(cap.currentCheckpoint(),'closed')
   assert.equal(gate.confirmed(),true)
   assert.equal(cap.checkpointCursor(),'complete')
   const shot=cap.snapshot()
   assert.equal(shot.rows.length,10)
   assert.equal(nativeCompletionCheckpoint(spec,shot,cap.checkpointCursor(),false),null)
   assert.equal(nativeCompletionCheckpoint(spec,shot,cap.checkpointCursor(),gate.confirmed()),'complete')
   assert.doesNotMatch(JSON.stringify(shot),/ratingValue|feel worse|хуже/u)
   // Verify automatic promotion against the actual branch question, before
   // manual review can conceal a missing draft binding for simple rest.
   const q=plan.closure.feedbackQuestion,answer=ru?'без изменений':'no change'
   const recheck=recheckNativeDraftHistory(scope.sessionId,spec,moodHistory(spec,scope.sessionId,q,answer))
   assert.deepEqual(recheck.rows.map(row=>row.fieldId),['change_observation'],tag)
   assert.equal(nativeDraftReviewCandidate(spec,q+' '+s.closure.finishQuestion,answer),null)
   assert.equal(nativeDraftReviewCandidate(spec,q,yes),null)
   assert.equal(nativeDraftReviewCandidate(spec,'«'+q+'»',answer),null)
   const autoEntries=[],auto=makeController(autoEntries)
   assert.ok(auto.setEntryCheck(shot,{action:'new',source:'automatic'}))
   assert.ok(await auto.flush())
   assert.ok(nativeAutoSaveVerifiedProtocol(spec,shot,auto,true,{state:'saved',fullyRetained:true,eventCount:3,recheck}))
   assert.ok(await auto.flush())
   assert.deepEqual(readNativeCheckpoint(autoEntries.at(-1),spec).rows,recheck.rows,tag)
   assert.ok(controller.approveMany(shot,shot.rows))
   assert.ok(controller.setCursor(shot,'complete',275))
   assert.ok(await controller.flush())
   const entry=entries.at(-1),read=readNativeCheckpoint(entry,spec)
   assert.deepEqual(read.rows,shot.rows,tag)
   assert.deepEqual(read.tension,skip?{before:null,after:null}:{before:7,after:0})
   assert.equal(readNativeProtocolDetails(entry).identity.scenarioReleaseId,edition)
   assert.equal(readNativeCheckpoint({...entry,text:entry.text+' extra'},spec),null)
   assert.throws(()=>nativeRehearsalJournalDraft({...shot,rows:[{...shot.rows[0],value:'unapproved'}]}))
   assert.equal(resolveExpressScenarioRelease(id,locale,edition).durationSeconds,480)
   assert.equal(assertNativeJournalScenarioMarker(entry),entry)
   assert.equal(assertNativeJournalScopeUnchanged(entries[0],entry),entry)
   assert.ok(entry.tags.includes('express_relax_'+id))
   assert.throws(()=>assertNativeJournalScenarioMarker({...entry,tags:[...entry.tags,'anti_stress_mini_caesar']}))
   const pin=scenarioReleaseId=>nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{compactExpress:true,relaxPreferences:true,personaId:id,scenarioReleaseId})
   assert.equal(readNativeCheckpoint(entry,pin(undefined)),null)
   for(const scenarioReleaseId of EXPRESS_EXECUTABLE_SCENARIO_RELEASE_IDS){
    if(scenarioReleaseId===edition)continue
    if(!resolveExpressScenarioRelease(id,locale,scenarioReleaseId))assert.throws(()=>pin(scenarioReleaseId))
    else assert.equal(readNativeCheckpoint(entry,pin(scenarioReleaseId)),null)
   }
   controller.close()
  }
 }
})


test('a question, a quote, a refusal and a stale invitation can never authorize a practice or farewell',()=>{
 for(const locale of ['ru','en']){
  const ru=locale==='ru',yes=ru?'да':'yes',other=ru?'Вам удобно сидеть?':'Are you sitting comfortably?'
  for(const kind of ['other','quoted','no','unsure','example','interim','unconfirmed']){
   const {s,cap,speak,say,step}=attempt('mira',locale)
   step(0,ru?'устал':'tired');step(1,yes)
   const offer=line(s.opening[2])
   speak(kind==='quoted'?'«'+offer+'»':kind==='example'?(ru?'Я не спрашиваю. ':'For example. ')+offer:offer)
   if(kind==='other')speak(other)
   if(kind==='no')say(ru?'мне не подходит':'no thank you')
   if(kind==='unconfirmed')cap.observe({inputTranscription:{text:yes},turnComplete:true},10,{humanSpeech:true})
   else if(kind==='interim')cap.observe({inputTranscription:{text:yes,finished:false},turnComplete:true},10,{humanSpeech:true})
   else say(kind==='unsure'?yes+'?':yes)
   assert.equal(cap.snapshot().rows.length,2,kind)
   assert.equal(cap.canPractice(),false)
   if(kind==='no')assert.match(cap.nextCorrection().realtimeInput.text,/accept the refusal/)
  }
  for(const answer of [yes+'?', '“'+yes+'”','«'+yes+'»',yes+'？',ru?'да, но не сейчас':'yes but not now']){
   const {gate,s}=attempt('harry',locale)
   gate.observe([{role:'coach',text:s.closure.finishQuestion}],{turnComplete:true,coachAudio:true})
   assert.equal(gate.awaitingConfirmation(),true)
   gate.observe([{role:'client',text:answer}])
   assert.equal(gate.confirmed(),false)
   gate.observe([{role:'client',text:ru?'стоп':'stop'}])
   assert.equal(gate.confirmed(),true)
  }
 }
})

test('a listener can decide after a clarification without another invitation or automatic start',()=>{
 for(const locale of ['ru','en']){
  const {cap,s,step,say,speak}=attempt('mira',locale)
  const yes=locale==='ru'?'да':'yes'
  step(0,locale==='ru'?'устал':'tired');step(1,yes)
  speak(line(s.opening[2]));say(yes+'?')
  const pause=cap.nextCorrection().realtimeInput.text.split('then wait: ')[1]
  assert.ok(pause);speak(pause)
  assert.equal(cap.currentCheckpoint(),'practice_permission')
  assert.equal(cap.canPractice(),false)
  assert.ok(say(yes))
  assert.equal(cap.currentCheckpoint(),'practice_focus')
  assert.equal(cap.canPractice(),false)
 }
})

test('late, missing, wrong or interrupted playback cannot unlock a later fragment or certify completion',()=>{
 for(const problem of ['low','caption-only','wrong','undrained','interrupted','late']){
  const {s,cap,speak,start,rate,pace,wait,p}=attempt()
  start('пол');rate(null);cap.takeContinuation()
  const plan=projection(s,'floor')
  const cue=pace(problem==='low'?70:390)
  if(problem!=='low'){
   assert.ok(cue.realtimeInput.text.endsWith(plan.beats[0].text))
   speak(plan.beats[problem==='wrong'?1:0].text,{audio:problem!=='caption-only',drain:problem!=='undrained'})
   if(problem==='interrupted')p.cancelActive()
   wait(problem==='late'?9000:3000)
   if(problem==='undrained'){assert.equal(pace(),null);p.reset()}
  }
  const result=problem==='low'?cue:pace()||cap.takeContinuation()
  assert.ok(result.realtimeInput.text.includes(s.closure.returnText),problem)
  assert.match(result.realtimeInput.text,problem==='low'?/времени мало/u:/раньше/u)
  assert.equal(cap.snapshot().incompletePractice,true)
  assert.equal(cap.checkpointCursor(),null)
  assert.equal(pace(),null)
 }
})

test('chosen work-free focus is bound in draft review without promoting raw consent',()=>{
 const {spec,s}=attempt('max')
 const q=s.opening[3].question
 for(const [a,index] of [['спешку',0],['действия',1],['желание что-то доказать',2],['просто отдохнём',3]]){
  assert.equal(nativeDraftReviewCandidate(spec,q,a)?.value,s.choices[index].label)
 }
 assert.equal(nativeDraftReviewCandidate(spec,q,'да'),null)
 assert.equal(nativeDraftReviewCandidate(spec,q,'действия или спешку'),null)
 assert.equal(nativeDraftReviewCandidate(spec,line(s.opening[2]),'да'),null)
 assert.equal(nativeDraftReviewCandidate(spec,s.closure.finishQuestion,'да'),null)
 assert.equal(expressRelaxCompletionTarget('ru','mira',edition).title,s.title)
})

test('private Mini uses one short distinct cue within the original server window and requires support',()=>{
 for(const locale of ['en','ru']){
  const cues=new Set()
  for(const personaId of coaches){
   const setup=buildMiniLiveSetup({vendor:{provider:'gemini_live',model:'gemini-3.8-live'},personaId,locale,template:miniTemplate})
   const prompt=setup.setup.systemInstruction.parts[0].text
   assert.match(prompt,/PRIVATE MINI —/)
   assert.doesNotMatch(prompt,/AUTHORIAL PERSPECTIVE AFTER READINESS|playful-attention-shift|300-second/)
   const record={turns:[{role:'client',text:locale==='ru'?'да':'yes'}],live:{consent:true},connectionId:'socket',startedAt:1000,locale,personaId,
    reviewedFields:[{fieldId:'practice_consent',status:'confirmed',value:'accepted'}]}
   const get=ms=>JSON.parse(miniLiveDirector(record,miniTemplate,1000+ms).split('consent: ')[1])
   assert.equal(get(106000).action,'reflect-and-wait')
   record.reviewedFields.push({fieldId:'ground_anchor',status:'confirmed',value:locale==='ru'?'стул':'chair'})
   const cue=get(106000)
   assert.equal(cue.action,'guide-one-cue-and-wait')
   assert.ok(prompt.includes(cue.instruction))
   assert.ok(cue.instruction.split(/\s+/u).length+6<=cue.maxPracticeSeconds)
   cues.add(cue.instruction)
   assert.equal(get(139000).action,'reflect-and-wait')
   record.reviewedFields[0].value='declined'
   assert.equal(get(106000).action,'respect-skip')
  }
  assert.equal(cues.size,coaches.length)
 }
})

test('a verified tool-directed reply belongs to exactly one subsequent application turn',()=>{
 const {s,cap,speak,say,now}=attempt()
 const d=createFreeTurnDirector({capture:cap,coachId:s.id})
 d.appTurn(cap.startCue());speak(line(s.opening[0]));d.complete()
 d.humanTurn()
 d.observeInput({inputTranscription:{text:'немного устал',finished:true}})
 d.toolCall({functionCalls:[{id:'one',name:FREE_TURN_DIRECTOR_TOOL}]})
 say('немного устал');d.complete()
 assert.equal(cap.takeContinuation(),null)
 const method=nextAttunedRelaxCue(cap,d,now(),10,290)
 assert.ok(method.realtimeInput.text.includes(line(s.opening[1])))
 d.appTurn(method);d.complete()
 assert.equal(nextAttunedRelaxCue(cap,d,now(),11,289),null)
})

test('private live selection cannot be bypassed by a guided cue or copied retry',()=>{
 for(const id of coaches)for(const locale of ['ru','en'])for(const mode of ['accepted','missing','discomfort','avoid']){
  const {s,spec,cap,p,start,rate,now}=attempt(id,locale)
  start();rate(null)
  const memory=mode==='missing'?null:{complete:true,discomfortPracticeIds:mode==='discomfort'?[spec.protocolSessionId]:[],avoidRepeatPracticeIds:mode==='avoid'?[spec.protocolSessionId]:[]}
  const gate=createExpressLivePracticeGate({spec,capture:cap,memory})
  const d=createFreeTurnDirector({capture:cap,coachId:id,practiceGate:gate})
  const cue=nextAttunedRelaxCue(cap,d,now(),90,390)
  assert.ok(cue)
  if(mode!=='accepted'){
   assert.doesNotMatch(cue.realtimeInput.text,/VERIFIED GUIDED PRACTICE/)
   assert.equal(cap.canPractice(),false)
   assert.equal(cap.snapshot().incompletePractice,true)
   assert.equal(d.allowPacing(),false)
   continue
  }
  assert.ok(p.ownsCue(cue),s.id)
  assert.equal(gate({guidedCue:cue,elapsedSeconds:90,remainingSeconds:1}),null)
  assert.throws(()=>d.appTurn(structuredClone(cue)),/BOUNDARY/)
  assert.throws(()=>createFreeTurnDirector({capture:cap,practiceGate:gate}).appTurn(cue),/BOUNDARY/)
  d.appTurn(cue)
  assert.equal(d.allowPacing(),true)
  assert.doesNotMatch(JSON.stringify(cue),/discomfortPracticeIds|avoidRepeatPracticeIds|sessionId|remainingSeconds/u)
 }
})

test('streaming PCM, one watchdog retry and parked silence preserve a single drained beat',()=>{
 const {s,start,cap,p,rate,now}=attempt()
 start();rate(null)
 const d=createFreeTurnDirector({capture:cap,coachId:s.id})
 const cue=nextAttunedRelaxCue(cap,d,now(),90,390),t=now()
 const beat=projection(s,s.choices[0].id).beats[0]
 d.appTurn(cue)
 p.observe({turnComplete:true},t+100,90,390,false,true);d.complete()
 assert.ok(p.ownsCue(cue))
 assert.equal(p.nextCue(t+200,90,390),null)
 d.appTurn(cue)
 for(let i=0;i<40;i++){p.noteAudio();p.playbackStart(t+1000+i*20)}
 assert.equal(p.ownsCue(cue),false)
 p.observe({outputTranscription:{text:beat.text},turnComplete:true},t+1799)
 assert.equal(p.pauseAtBoundary(t+1799),false)
 p.playbackEnd(t+1800);d.complete()
 assert.throws(()=>d.appTurn(cue),/BOUNDARY/)
 assert.equal(p.quietRemainingMs(t+2300),beat.quietAfterMs-500)
 assert.equal(p.pauseAtBoundary(t+2300),true)
 assert.equal(p.nextCue(t+9000,99,201),null)
 assert.equal(p.resumeAfterPause(t+32300),true)
 assert.equal(p.quietRemainingMs(t+32300),beat.quietAfterMs-500)
 const due=t+31800+beat.quietAfterMs
 assert.equal(p.nextCue(due-1,100,380),null)
 const second=nextAttunedRelaxCue(cap,d,due,100,380)
 assert.ok(p.ownsCue(second))
 d.appTurn(second)
 assert.equal(cap.snapshot().incompletePractice,undefined)
 p.reset();cap.resetBoundary()
 assert.equal(cap.snapshot().incompletePractice,true)
 assert.ok(cap.resumeCue());assert.equal(cap.resumeCue(),null)
})

test('a stale parked break never earns practice credit or a new beat',()=>{
 const {s,start,cap,p,rate,pace,now,speak}=attempt()
 start();rate(null);assert.ok(pace())
 speak(projection(s,s.choices[0].id).beats[0].text)
 assert.ok(p.pauseAtBoundary(now()))
 assert.equal(p.resumeAfterPause(now()+600000),false)
 assert.equal(pace(),null)
 assert.equal(cap.snapshot().incompletePractice,true)
 assert.equal(cap.checkpointCursor(),null)
})

// Regression: owner EN iPhone 13 Dec, answered "stress" to the current-mood
// question, but Draft said needs review and Reviewed stayed empty.
function moodHistory(spec,sessionId,question,answer,settled=true){
 const at=Date.parse('2026-12-13T17:50:00Z')
 const meta=normalizeNativeDraft({schema:'HH_NATIVE_DRAFT_V1',sessionId,program:spec.program,courseSessionId:spec.courseSessionId,coachId:spec.coachId,locale:spec.locale,version:spec.version,releaseId:spec.releaseId??null,chunkIndex:0,
  events:[{sequence:1,atMs:at,coach:question},{sequence:2,atMs:at+1,client:answer,inputFinal:true},...(settled?[{sequence:3,atMs:at+2,client:answer}]:[])]})
 return [{id:crypto.randomUUID(),revision:1,kind:'note',goalId:null,locale:spec.locale,timezone:'UTC',localDay:'2026-12-13',tags:['native-draft-v1',sessionId],nativeDraft:meta,text:renderNativeDraft(meta)}]
}
test('stress is the same current-state answer in raw replay and the reviewed projection, never consent',()=>{
 for(const coach of coaches)for(const locale of ['ru','en']){
  const answer=locale==='ru'?'стресс':'stress',tension=locale==='ru'?'Напряжение':'Tension'
  const old=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,compactExpress:true,personaId:coach})
  const field=old.fields.find(f=>f.id==='opening_preference'),permission=old.fields.find(f=>f.id==='practice_permission')
  const id=crypto.randomUUID(),history=moodHistory(old,id,field.question,answer),before=structuredClone(history)
  const reviewed=nativeDraftReviewCandidate(old,field.question,answer)
  assert.equal(reviewed?.value,tension,coach+'/'+locale)
  const checked=recheckNativeDraftHistory(id,old,history)
  assert.deepEqual(checked.rows.find(r=>r.fieldId===field.id),reviewed)
  assert.equal(checked.attempts.find(a=>a.text===answer)?.fieldId,field.id)
  assert.equal(nativeVerifiedEvidence(old,reviewed,{recheck:checked,eventCount:3},nativeRehearsalReviewedRow),2)
  const provisional=recheckNativeDraftHistory(id,old,moodHistory(old,id,field.question,answer,false))
  assert.equal(nativeVerifiedEvidence(old,reviewed,{recheck:provisional,eventCount:2},nativeRehearsalReviewedRow),null)
  assert.deepEqual(history,before)
  assert.equal(nativeDraftReviewCandidate(old,permission.question,answer),null)
  assert.equal(nativeRelaxDraftChoice(permission,locale==='ru'?'не совсем':'not really',locale),null)
  assert.equal(nativeRelaxDraftChoice(permission,locale==='ru'?'не совсем':'not really',locale,permission.question)?.value,locale==='ru'?'Нет':'No')
  assert.equal(nativeRelaxDraftChoice(field,locale==='ru'?'не в стрессе':'not stressed',locale,field.question),null)
  const a=attempt(coach,locale)
  const shot=a.step(0,answer),q=line(a.s.opening[0])
  const candidate=nativeDraftReviewCandidate(a.spec,q,answer)
  assert.ok(candidate&&shot?.rows.some(r=>r.fieldId==='current_state'&&r.value===candidate.value))
  const freshHistory=moodHistory(a.spec,a.scope.sessionId,q,answer)
  const replay=recheckNativeDraftHistory(a.scope.sessionId,a.spec,freshHistory)
  assert.deepEqual(replay.rows.find(r=>r.fieldId==='current_state'),candidate)
  assert.equal(replay.attempts.find(x=>x.text===answer)?.fieldId,'current_state')
  assert.equal(candidate.value,tension)
  assert.equal(nativeVerifiedEvidence(a.spec,candidate,{recheck:replay,eventCount:3},nativeRehearsalReviewedRow),2)
  const provisionalFresh=recheckNativeDraftHistory(a.scope.sessionId,a.spec,moodHistory(a.spec,a.scope.sessionId,q,answer,false))
  assert.equal(nativeVerifiedEvidence(a.spec,candidate,{recheck:provisionalFresh,eventCount:2},nativeRehearsalReviewedRow),null)
  assert.equal(a.cap.canPractice(),false)
 }
})

test('transcript replay cannot erase live permission, grant consent or advance a restored draft',()=>{
 for(const coach of coaches)for(const locale of ['ru','en']){
  const a=attempt(coach,locale),{spec,cap,scope,s}=a
  const replay=recheckNativeDraftHistory(scope.sessionId,spec,moodHistory(spec,scope.sessionId,line(s.opening[2]),locale==='ru'?'да':'yes'))
  const present=shot=>nativeDraftPresentation(shot,replay)
  const rail=()=>nativeRehearsalStageRail(spec,present(cap.snapshot()),cap.dialogueStageId())
  assert.ok(!replay.rows.some(row=>row.fieldId==='practice_permission'))
  assert.deepEqual(present(cap.snapshot()).rows,[])
  a.start()
  const shot=cap.snapshot(),row=shot.rows.find(r=>r.fieldId==='practice_permission')
  assert.ok(row)
  assert.equal(nativeVerifiedEvidence(spec,row,{recheck:replay,eventCount:3},nativeRehearsalReviewedRow),null)
  assert.equal(rail().position,5,coach+'/'+locale)
  assert.equal(rail().recorded,4)
  assert.ok(!present(structuredClone(shot)).rows.some(r=>r.fieldId==='practice_permission'))
  assert.equal(cap.canPractice(),false)
  a.rate(null)
  assert.equal(rail().position,6)
  assert.ok(!rail().blockedByProtocol)
 }
})

test('the midpoint requires audible delivery and a new complete human choice, with no rating or second-half on refusal',()=>{
 for(const [speech,decision] of [['продолжим','continued'],['лучше завершить','ended']]){
  const {s,cap,p,start,rate,pace,speak,say,wait}=attempt()
  const plan=projection(s,s.choices[0].id)
  start();rate(null)
  for(const b of plan.beats.slice(0,plan.checkIn.afterBeat)){
   assert.ok(pace()?.realtimeInput.text.endsWith(b.text))
   speak(b.text);wait(b.quietAfterMs)
  }
  const midpoint=pace()
  assert.ok(midpoint?.realtimeInput.text.includes(plan.checkIn.question))
  assert.equal(cap.assessmentCheckpoint(),null)
  say('продолжим') // not attributable before the spoken question
  assert.equal(cap.practiceCheckIn(),'waiting')
  speak(plan.checkIn.question)
  p.cancelActive() // the real mic-start path must not cancel a midpoint reply
  assert.ok(p.isActive())
  say('«продолжим»') // quotation is not a choice
  assert.equal(cap.practiceCheckIn(),'waiting')
  // A clarification cue is the same question, never a new stage.
  const clarification=pace()
  if(clarification)speak(plan.checkIn.question)
  say(speech)
  assert.equal(cap.practiceCheckIn(),decision)
  const next=(cap.takeContinuation()||pace())?.realtimeInput.text
  if(decision==='continued')assert.ok(next?.endsWith(plan.beats[plan.checkIn.afterBeat].text))
  else{assert.ok(next?.includes(s.closure.returnText));assert.equal(cap.snapshot().incompletePractice,true)}
 }
})
