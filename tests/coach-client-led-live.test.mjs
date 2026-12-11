import test from 'node:test'
import assert from 'node:assert/strict'
import {geminiFreeLiveCheckpoint} from '../lib/coaching/gemini-live-free.mjs'
import {newCoachSession,advanceCoachSession} from '../lib/coaching/session-authority.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/persona-registry.mjs'
const actor={id:'99999999-0000-4000-8000-000000000001',claims:{session_id:'11111111-0000-4000-8000-000000000001'}}
const request=(personaId,locale,message,extra={})=>({personaId,locale,message,settings:{},turns:[],consent:true,voiceConsent:true,trainingUseConsent:true,...extra})
const examples=[['ru','Просто выслушайте меня.','Пожалуйста, без советов.','Мне тяжело на работе.'],['en','Just listen to me.','Please, no advice.','This week at work has been hard.'],['es','Solo escúchame.','Sin consejos, por favor.','Esta semana en el trabajo ha sido difícil.']]

test('Live boundaries outrank opening and field-repair questions for each public coach and locale',()=>{
 for(const personaId of PUBLIC_COACH_PERSONA_IDS)for(const [locale,listen] of examples){
  const result=geminiFreeLiveCheckpoint(request(personaId,locale,listen))
  assert.equal(result.openingProgress.completed,false)
  assert.equal(result.readiness.ready,false)
  assert.equal(result.interventionId,'listen_without_advice')
  assert.match(result.guidance,/No questions until/)
  assert.match(result.guidance,/No advice, exercises or action planning/)
  assert.match(result.guidance,/Keep unanswered opening\/course fields pending/)
  assert.ok(result.guidance.length<=620)
  assert.doesNotMatch(result.guidance,/[?？]/u)
 }
})
test('Live needs survive an empty client history through server authority without advancing evidence',()=>{
 for(const [locale,listen,,continuation] of examples){
  const session=newCoachSession(actor,'mira')
  const paused=advanceCoachSession(session,{message:listen,locale}).session
  const result=geminiFreeLiveCheckpoint(request('mira',locale,continuation),{methodSession:paused})
  assert.equal(result.__methodSession.noQuestions,true)
  assert.equal(result.__methodSession.noAdvice,true)
  assert.equal(result.__methodSession.listeningRequested,true)
  assert.equal(result.interventionId,'listen_without_advice')
  assert.equal(result.readiness.ready,false)
  assert.match(result.guidance,/No questions until/)
 }
})
test('no advice alone keeps a useful permitted question available in the Live cue',()=>{
 for(const [locale,,noAdvice] of examples){
  const result=geminiFreeLiveCheckpoint(request('mira',locale,noAdvice))
  assert.match(result.guidance,/No advice/)
  assert.match(result.guidance,/At most one useful permitted question/)
  assert.doesNotMatch(result.guidance,/No questions until/)
 }
})
test('Live boundary cue pauses a thematic checkpoint instead of replacing it with a new answer',()=>{
 const result=geminiFreeLiveCheckpoint(request('mira','ru','Без вопросов.',{courseSessionId:'goal_result',openingHistory:['да','Анна','цель','спокойно','да']}))
 assert.match(result.guidance,/No questions until/)
 assert.match(result.guidance,/Infer no answer, consent, save or advancement/)
 assert.equal(result.readiness.ready,false)
 assert.doesNotMatch(result.guidance,/[?？]/u)
})
