import {test} from 'node:test'
import assert from 'node:assert/strict'
import {GUIDED_IMMERSION_EXISTING_COURSE_IDS as coaches,GUIDED_IMMERSION_RELEASE as edition} from '../lib/coaching/express-relax-guided-immersion.mjs'
import {attunedRestScenario,resolveAttunedRestPlan} from '../lib/coaching/express-relax-attuned-depth.mjs'
import {createNativeRehearsalCapture,nativeAttunedRelaxReviewSpec,nativeRuntimeScenarioSpec,nativeRehearsalJournalDraft,nativeDraftReviewCandidate} from '../lib/coaching/native-rehearsal-protocol.mjs'
import {createNativeReviewedAutosave,readNativeCheckpoint} from '../lib/coaching/native-rehearsal-reviewed-save.mjs'
import {createNativeJournalSaver} from '../lib/coaching/native-journal-outbox.mjs'
import {readNativeProtocolDetails} from '../lib/coaching/native-protocol-page.mjs'
import {resolveExpressScenarioRelease,EXPRESS_EXECUTABLE_SCENARIO_RELEASE_IDS} from '../lib/coaching/express-scenario-releases.mjs'
import {submitAttunedRating} from '../lib/coaching/express-relax-private-rating.mjs'
import {createNativeCompletionGate,nativeCompletionCheckpoint} from '../lib/coaching/native-completion-consent.mjs'
import {buildMiniLiveSetup,miniLiveDirector} from '../lib/coaching/anti-stress-mini-live.mjs'
import {miniTemplate} from './helpers/anti-stress-mini-live.mjs'
import {expressRelaxCompletionTarget} from '../lib/coaching/express-relax-completion.mjs'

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
   assert.ok(plan.beats.every(b=>!/[?¿{}]/u.test(b.text)))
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
 const spec=nativeAttunedRelaxReviewSpec(coach,locale,edition)
 const cap=createNativeRehearsalCapture(scope.sessionId,spec,{attunedScope:scope})
 const gate=createNativeCompletionGate(locale,{deepRest:true}),p=cap.practicePacer
 let now=1000
 function observe(content,mic=false){
  const sample=cap.observe(content,now,{humanSpeech:mic})
  p.observe(content,now)
  return sample
 }
 function speak(text,{drain=true,audio=true,duration=9000}={}){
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
 const pace=(seconds=220)=>p.nextCue(now,300-seconds,seconds)
 return {s,spec,scope,cap,p,gate,step,speak,say,start,rate,pace,wait:ms=>{now+=ms}}
}

test('every admitted-language coach follows the actual selected branch and the complete feedback sequence',async()=>{
 for(const id of coaches)for(const locale of ['ru','en']){
  const ru=locale==='ru',yes=ru?'да':'yes'
  for(const choice of attunedRestScenario(id,locale,'express').choices){
   const {s,spec,scope,cap,gate,speak,say,start,rate,pace,wait}=attempt(id,locale)
   const plan=projection(s,choice.id),tag=[id,locale,choice.id].join('/')
   const entries=[]
   const saver=createNativeJournalSaver(null,'test',spec,{outbox:{async stage(scope,draft){return {scope,draft}}}})
   const controller=createNativeReviewedAutosave({sessionId:scope.sessionId,accountId:'test',spec,timezone:'UTC',
    localDay:'2026-12-13',stage:d=>saver.stage(d),save:async d=>{const entry={...d,revision:d.revision+1};entries.push(entry);return entry}})
   assert.ok(controller.setEntryCheck(cap.snapshot(),{action:'new',source:'automatic'}))
   assert.ok(await controller.flush())
   start(choice.label)
   assert.equal(pace(),null)
   const skip=choice.id==='rest'
   rate(skip?null:7,controller)
   assert.equal(cap.takeContinuation(),null)
   let remaining=210
   for(const b of plan.beats){
    const wire=pace(remaining)
    assert.deepEqual(Object.keys(wire),['realtimeInput'])
    assert.ok(wire.realtimeInput.text.endsWith(b.text),tag+' #'+b.id)
    assert.equal(pace(remaining),null)
    speak(b.text)
    wait(b.quietAfterMs-1)
    assert.equal(pace(remaining),null)
    wait(1);remaining-=9+b.quietAfterMs/1000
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
   assert.ok(controller.approveMany(shot,shot.rows))
   assert.ok(controller.setCursor(shot,'complete',275))
   assert.ok(await controller.flush())
   const entry=entries.at(-1),read=readNativeCheckpoint(entry,spec)
   assert.deepEqual(read.rows,shot.rows,tag)
   assert.deepEqual(read.tension,skip?{before:null,after:null}:{before:7,after:0})
   assert.equal(readNativeProtocolDetails(entry).identity.scenarioReleaseId,edition)
   assert.equal(readNativeCheckpoint({...entry,text:entry.text+' extra'},spec),null)
   assert.throws(()=>nativeRehearsalJournalDraft({...shot,rows:[{...shot.rows[0],value:'unapproved'}]}))
   assert.equal(resolveExpressScenarioRelease(id,locale,edition),null)
   for(const scenarioReleaseId of EXPRESS_EXECUTABLE_SCENARIO_RELEASE_IDS){
    const old=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{compactExpress:true,relaxPreferences:true,personaId:id,scenarioReleaseId})
    assert.equal(readNativeCheckpoint(entry,old),null)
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
  const cue=pace(problem==='low'?70:210)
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
