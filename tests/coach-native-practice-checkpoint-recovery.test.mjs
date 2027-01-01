import test from 'node:test'
import assert from 'node:assert/strict'
import {attunedRestScenario} from '../lib/coaching/express-relax-attuned-depth.mjs'
import {nativeRuntimeScenarioSpec,createNativeRehearsalCapture} from '../lib/coaching/native-rehearsal-protocol.mjs'
import {submitAttunedRating} from '../lib/coaching/express-relax-private-rating.mjs'
import {GUIDED_IMMERSION_RELEASE} from '../lib/coaching/express-relax-guided-immersion.mjs'
function fixture(){
 const locale='ru',coach='harry',s=attunedRestScenario(coach,locale,'express')
 const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{compactExpress:true,relaxPreferences:true,personaId:coach,scenarioReleaseId:GUIDED_IMMERSION_RELEASE})
 const scope={sessionId:'fixture_session',attemptId:'fixture_attempt',revision:1,locale,coachId:coach,releaseId:s.releaseId,readinessVerified:true}
 const cap=createNativeRehearsalCapture(scope.sessionId,spec,{attunedScope:scope}),p=cap.practicePacer
 let time=1000
 function speak(i,heard=true,drained=true){
  if(heard){p.noteAudio();p.playbackStart(time)}
  time+=3000
  cap.observe({outputTranscription:{text:[s.opening[i].lead,s.opening[i].question].filter(Boolean).join(' ')},turnComplete:true},time)
  if(heard&&drained)p.playbackEnd(time)
 }
 function frame(content,mic=true){return cap.observe(content,time+=1000,{humanSpeech:mic})}
 for(const [i,text] of ['немного устал','мне подходит'].entries()){
  speak(i);assert.ok(frame({inputTranscription:{text,finished:true},turnComplete:true}));cap.takeContinuation()
 }
 return {s,spec,cap,speak,frame}
}
for(const [caseId,expected] of Object.entries({markerless:true,explicit:true,split:true,separateHypothesis:false,noMic:false,unheard:false,undrained:false,uncertain:false,rejected:false,justMarker:false})){
 test('settled practice permission: '+caseId,()=>{
  const {s,cap,speak,frame}=fixture()
  speak(2,caseId!=='unheard',caseId!=='undrained')
  if(caseId==='split'){frame({inputTranscription:{text:'давай',finished:false}});frame({inputTranscription:{finished:true}})}
  if(caseId==='separateHypothesis')frame({interimInputTranscription:{text:'давай'}})
  const response=caseId==='split'?{}:caseId==='separateHypothesis'||caseId==='justMarker'?{inputTranscription:{finished:true}}:caseId==='explicit'?{inputTranscription:{text:'давай',finished:true}}:caseId==='rejected'?{inputTranscription:{text:'давай'},inputRejected:true}:{inputTranscription:{text:caseId==='uncertain'?'давай, хотя не уверен':'давай'}}
  assert.equal(Boolean(frame({...response,turnComplete:true},caseId!=='noMic')),expected)
  if(expected){assert.ok(cap.takeContinuation().realtimeInput.text.includes(s.opening[3].question));assert.ok(!cap.canPractice())}
 })
}
test('interruption reissues an undrained invitation once; early yes cannot authorize it',()=>{
 const {s,cap,speak,frame}=fixture()
 speak(2,true,false)
 cap.resetBoundary({preserveQuestion:true})
 assert.equal(frame({inputTranscription:{text:'давай'},turnComplete:true}),null)
 const correction=cap.nextCorrection()
 assert.ok(correction?.realtimeInput?.text.includes(s.opening[2].question))
 assert.equal(cap.nextCorrection(),null)
 assert.ok(!cap.canPractice())
 speak(2)
 assert.ok(frame({inputTranscription:{text:'давай'},turnComplete:true}))
 assert.ok(!cap.canPractice())
})


test('a digit spoken over the unfinished rating prompt cannot rate; repeat once and accept private Skip',()=>{
 const {s,spec,cap,speak,frame}=fixture()
 speak(2);assert.ok(frame({inputTranscription:{text:'давай'},turnComplete:true}));cap.takeContinuation()
 speak(3);assert.ok(frame({inputTranscription:{text:'просто отдых',finished:true},turnComplete:true}));cap.takeContinuation()
 speak(4,true,false)
 assert.equal(cap.assessmentCheckpoint(),null)
 cap.resetBoundary({preserveQuestion:true})
 assert.equal(frame({inputTranscription:{text:'семь',finished:true},turnComplete:true}),null)
 assert.ok(cap.nextCorrection()?.realtimeInput?.text.includes(s.opening[4].question))
 assert.equal(cap.nextCorrection(),null)
 speak(4)
 const assessment=cap.assessmentCheckpoint()
 assert.equal(assessment?.when,'before')
 assert.equal(frame({inputTranscription:{text:'семь',finished:true},turnComplete:true}),null)
 assert.ok(cap.assessmentCheckpoint())
 assert.equal(submitAttunedRating({spec,snapshot:cap.snapshot(),assessment,when:'before',skip:true,onDecision:row=>cap.submitAssessmentDecision(row)}),true)
 assert.equal(cap.assessmentCheckpoint(),null)
 assert.ok(cap.canPractice())
})

test('an unconfirmed generic yes never authorizes imagery',()=>{
 const {cap,speak,frame}=fixture()
 speak(2)
 assert.equal(frame({inputTranscription:{text:'да'},turnComplete:true}),null)
 assert.equal(cap.snapshot().rows.length,2)
 assert.equal(cap.canPractice(),false)
})
