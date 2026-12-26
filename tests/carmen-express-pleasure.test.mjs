import test from 'node:test'
import assert from 'node:assert/strict'
import {attunedRestScenario,resolveAttunedRestPlan,attunedRestDeliveryComplete} from '../lib/coaching/express-relax-attuned-depth.mjs'

const phases=['current_state','method_resonance','practice_permission','practice_focus','baseline_tension']
function verifiedOpening(s,focusId){
 const scope={releaseId:s.releaseId,sessionId:'fixture',attemptId:'attempt',coachId:s.id,locale:s.locale,revision:1}
 const rows=s.opening.map((f,i)=>({...scope,fieldId:f.id,sequence:i+1,verified:true,source:i===4?'private-ui':'human',finalHumanTurn:true,finalInput:true,
  outcome:['answered','aligned','accepted',focusId==='rest'?'rest':'selected','skipped'][i],explicitConsent:true,explicitFocus:true,focusId}))
 return {scope,rows}
}
for(const locale of ['ru','en'])test('Carmen '+locale+' shares the standard opening, pacing and return while savoring ordinary pleasure',()=>{
 const s=attunedRestScenario('carmen',locale,'express'),other=attunedRestScenario('mira',locale,'express')
 assert.equal(s.status,'course')
 assert.deepEqual(s.opening.map(x=>x.id),phases)
 assert.deepEqual(s.opening.map(x=>x.id),other.opening.map(x=>x.id))
 assert.deepEqual(s.timing,other.timing)
 assert.equal(s.checkIn.afterBeat,other.checkIn.afterBeat)
 assert.equal(s.beats.length,10)
 assert.equal(s.closure.finalStateQuestion,other.closure.finalStateQuestion)
 assert.equal(s.closure.processFeedbackQuestion,other.closure.processFeedbackQuestion)
 assert.match(s.methodExplanation,locale==='ru'?/насладиться/:/enjoy/)
 assert.match(s.closure.feedbackQuestion,locale==='ru'?/приятно/:/pleasurable/)
 assert.match(s.tone,/ordinary nonsexual sensory pleasure/)
 assert.equal(s.requiresBodyAssessment,false)
 for(const focusId of ['warmth','softness','support','external','rest']){
  const {scope,rows}=verifiedOpening(s,focusId)
  assert.equal(resolveAttunedRestPlan(scope,rows.slice(0,2),[]),null,'cannot skip opening')
  assert.equal(resolveAttunedRestPlan(scope,rows.map((row,i)=>i===2?{...row,explicitConsent:false}:row),[]),null,'practice consent is required')
  const plan=resolveAttunedRestPlan(scope,rows,[])
  assert.ok(plan,focusId)
  assert.equal(plan.selectedFocusId,focusId)
  assert.equal(plan.beats.length,10)
  assert.equal(plan.recommendedDurationSeconds,480,focusId)
  assert.ok(plan.plannedSlackMs>=30000,focusId)
  assert.ok(plan.beats.every(beat=>!/[{}]/.test(beat.text)))
  if(['warmth','softness','support'].includes(focusId)){
   assert.match(plan.beats.map(b=>b.text).join(' '),locale==='ru'?/удовольств|наслажд|наслад/:/pleasure|enjoy|savor/)
   assert.match(plan.beats[3].text,locale==='ru'?/приятн/:/feel|enjoy|pleasur/)
  }
  if(focusId==='rest')assert.equal(plan.closure.feedbackQuestion,locale==='ru'?'Что вы заметили за это время?':'What did you notice during this time?')
 }
})
test('Spanish remains editorial and the deeper Carmen edition keeps its distinct longer sequence',()=>{
 const es=attunedRestScenario('carmen','es','express'),depth=attunedRestScenario('carmen','ru','depth')
 assert.equal(es.status,'admission-held')
 assert.equal(depth.timing.durationSeconds,600)
 assert.equal(depth.beats.length,14)
 assert.match(depth.methodExplanation,/свобода чувствовать себя живым/)
})

test('Carmen RU external focus fits the practice floor at the fastest suggested pace without credit for missing audio',()=>{
 const scenario=attunedRestScenario('carmen','ru','express')
 const {scope,rows}=verifiedOpening(scenario,'external')
 const {beats,timing}=resolveAttunedRestPlan(scope,rows,[])
 const fastest=Math.max(...timing.voiceTargetWpm)
 const actualAudioMs=beats.reduce((ms,beat)=>ms+Math.floor(beat.text.trim().split(/\s+/).length*60000/fastest),0)
 const actualQuietMs=beats.reduce((ms,beat)=>ms+beat.quietAfterMs,0)
 const evidence={...scope,verified:true,paused:false,stopped:false,connected:true,interrupted:false,
  checkInContinued:true,lastAudioDrained:true,completedBeatIds:beats.map(b=>b.id),actualAudioMs,actualQuietMs}
 assert.equal(attunedRestDeliveryComplete(scope,rows,[],evidence),true)
 assert.equal(attunedRestDeliveryComplete(scope,rows,[],{...evidence,actualAudioMs:timing.minPracticeSeconds*1000-actualQuietMs-1}),false)
 assert.equal(attunedRestDeliveryComplete(scope,rows,[],{...evidence,checkInContinued:false}),false)
})
