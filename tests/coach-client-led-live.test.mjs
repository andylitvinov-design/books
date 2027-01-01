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

import {coachStageDialogueInstruction,COACH_LIVE_INTERRUPTION_RULE,isBusinessCoachingSession} from '../lib/coaching/coach-dialogue-mode.mjs'
import {businessStageFocus,businessQuestionOutOfOrder} from '../lib/coaching/coach-course-protocol-schema.mjs'
import {coachSessionDirective,enforceCoachSessionDirective} from '../lib/coaching/coach-session-director.mjs'
import {buildCoachBehaviorPolicy} from '../lib/coaching/persona-registry.mjs'
import {geminiFreeLiveSetup,normalizeGeminiFreeLiveStart} from '../lib/coaching/gemini-live-free.mjs'
import {lockedCoachSessionVoice} from '../lib/coaching/gemini-voice-catalog.mjs'
import {authoredProtocolTemplates} from '../lib/coaching/protocol-template-seed.mjs'
import {COACH_PROGRAM_SESSIONS} from '../lib/coaching/coach-program-topics.mjs'
import {BUSINESS_DAYBOOK_COACH_IDS} from '../lib/coaching/business-daybook-coach-scenarios.mjs'
import {thematicScenarioVersion} from '../lib/coaching/session-blueprint.mjs'
const businessIds=[...BUSINESS_DAYBOOK_COACH_IDS,...COACH_PROGRAM_SESSIONS.filter(s=>['business','goal'].includes(s.programId)).map(s=>s.id)]
const editions=authoredProtocolTemplates().filter(({current,template})=>current&&businessIds.includes(template.sessionId))
test('business strictness comes only from admitted session identity, independent of persona and locale',t=>{
 for(const id of businessIds)assert.equal(isBusinessCoachingSession(id),true,id)
 for(const id of ['goal_v2_1','clarity_day_1','life_direction','business_daybook_88','goal_forged',null])assert.equal(isBusinessCoachingSession(id),false)
 let setups=0
 for(const personaId of PUBLIC_COACH_PERSONA_IDS)for(const locale of ['ru','en','es']){
  const voiceName=lockedCoachSessionVoice(personaId,locale)
  if(!voiceName)continue
  for(const courseSessionId of ['business_daybook_1','goal_v2_1','life_direction']){
   const start=normalizeGeminiFreeLiveStart({personaId,locale,voiceName,settings:{},consent:true,voiceConsent:true,
    trainingUseConsent:true,courseSessionId,courseScenarioVersion:thematicScenarioVersion(courseSessionId)})
   const text=geminiFreeLiveSetup(start).systemInstruction.parts[0].text
   assert.equal(text.split(coachStageDialogueInstruction(courseSessionId)).length,2)
   assert.equal(text.split(COACH_LIVE_INTERRUPTION_RULE).length,2)
   assert.equal(text.includes('BUSINESS COACHING:'),courseSessionId==='business_daybook_1')
   setups++
  }
 }
 assert.ok(setups>0)
 t.diagnostic(setups+' locked-voice setups, with no provider connections')
})
test('business order follows the registered stage list and reviewed decisions, including gaps and explicit skips',()=>{
 assert.deepEqual(new Set(editions.map(e=>e.template.sessionId)),new Set(businessIds))
 for(const {template} of editions)for(const locale of ['en','ru','es']){
  const id=template.sessionId
  const input={courseSessionId:id,locale,courseTemplate:template,courseScenarioVersion:thematicScenarioVersion(id),decidedFieldIds:[]}
  const ordered=template.stages.flatMap(s=>template.fields.filter(f=>f.stageId===s.id))
  for(const [i,field] of ordered.entries()){
   const businessStage=businessStageFocus(input)
   assert.deepEqual(businessStage,{stageId:field.stageId,fieldId:field.id},id)
   const state={...input,businessStage}
   assert.equal(businessQuestionOutOfOrder(state,field.question[locale]),false)
   assert.equal(businessQuestionOutOfOrder(state,'Could we explore that detail?'),false)
   const later=ordered.slice(i+1).find(f=>f.stageId!==field.stageId)
   if(later)assert.equal(businessQuestionOutOfOrder(state,later.question[locale]),true)
   input.decidedFieldIds.push(field.id)
  }
  const reviewed=businessStageFocus(input)
  assert.deepEqual(reviewed,{allReviewed:true})
  for(const field of ordered)assert.equal(businessQuestionOutOfOrder({...input,businessStage:reviewed},field.question[locale]),true)
  assert.equal(businessQuestionOutOfOrder(undefined,ordered[0].question[locale]),false)
  input.decidedFieldIds.splice(1,1)
  assert.equal(businessStageFocus(input).fieldId,ordered[1].id)
  assert.equal(businessStageFocus({...input,courseTemplate:undefined}),null)
  assert.equal(businessStageFocus({...input,courseTemplate:{...template,sessionId:'other'}}),null)
 }
})
test('Business Live repairs a premature authored question without echoing it or exposing the answer. Text retains the reflection.',()=>{
 const courseSessionId='business_daybook_1',courseTemplate=editions.find(e=>e.template.sessionId===courseSessionId).template
 const [first,second,,later]=courseTemplate.fields
 const body=request('mira','ru','Новые заказы в этом месяце составили только треть выручки.',{
  openingHistory:['да','Анна','цель','спокойно','да'],elapsedSeconds:510,
  courseSessionId,courseScenarioVersion:courseTemplate.schemaVersion,
  turns:[{role:'user',content:'У меня бизнес, я хочу обсуждать выручку этого года.'},{role:'assistant',content:later.question.ru}]})
 const pinned={courseTemplate,decidedFieldIds:[first.id]}
 const result=geminiFreeLiveCheckpoint(body,pinned)
 assert.ok(result.scenarioSignal.codes.includes('possible_off_stage_question'))
 assert.ok(result.backgroundAccent.includes(second.id))
 assert.ok(result.guidance.includes(second.id))
 for(const value of [body.message,later.question.ru,'Session phase:'])assert.ok(!result.guidance.includes(value))
 const persona=buildCoachBehaviorPolicy('mira',{},'ru')
 const d=coachSessionDirective({...body,...pinned},persona)
 const reflection='Вы заметили, что доля новых заказов уменьшилась.'
 const answer=q=>enforceCoachSessionDirective({mode:'ai',message:reflection+' '+q},d).message
 assert.equal(answer(later.question.ru),reflection)
 assert.equal(answer(first.question.ru),reflection)
 assert.equal(answer(second.question.ru),reflection+' '+second.question.ru)
 const natural='Что в этой цифре для вас особенно важно?'
 assert.equal(answer(natural),reflection+' '+natural)
 const resumed=coachSessionDirective({...body,turns:[],courseTemplate,decidedFieldIds:courseTemplate.fields.map(f=>f.id)},persona)
 assert.equal(resumed.businessStage.allReviewed,true)
 assert.equal(enforceCoachSessionDirective({mode:'ai',message:reflection+' '+first.question.ru},resumed).message,reflection)
 assert.equal(enforceCoachSessionDirective({mode:'ai',message:reflection+' '+natural},resumed).message,reflection+' '+natural)
 for(const change of [{message:'Просто выслушай меня.'},{message:'Что вы имеете в виду?'},{openingHistory:[]},{elapsedSeconds:1150}]){
  const directive=coachSessionDirective({...body,...pinned,...change},persona)
  assert.equal(directive.businessStage,undefined)
 }
 assert.deepEqual(pinned.decidedFieldIds,[first.id])
})

import {checkpointConfirmation} from '../lib/coaching/coach-course-question-binding.mjs'
import {parseConversationalCoachReply} from '../lib/coaching/conversational-persona.mjs'
test('English business constraints remain a question, never a waiver for surrounding advice',()=>{
 for(const courseSessionId of ['goal_resources','goal_obstacles']){
  const courseTemplate=editions.find(e=>e.template.sessionId===courseSessionId).template
  const focus=courseTemplate.fields.find(f=>f.id==='limits')
  const d=coachSessionDirective({locale:'en',courseSessionId,courseTemplate,courseScenarioVersion:thematicScenarioVersion(courseSessionId),
   decidedFieldIds:courseTemplate.fields.filter(f=>f!==focus).map(f=>f.id),turns:[],
   openingHistory:['yes','call me Maya','challenge','I am a little tired','sure'],
   message:'My team is splitting the work between two offices.'},buildCoachBehaviorPolicy('mira',{},'en'))
  assert.equal(d.businessStage.fieldId,'limits')
  const message='Your team is working across two offices. '+focus.question.en
  assert.equal(enforceCoachSessionDirective({mode:'ai',message},d).message,message)
  assert.throws(()=>enforceCoachSessionDirective({mode:'ai',message:'You need to quit. '+message},d),/RESPONSE_INVALID/)
 }
})
test('a specific reflection can precede a literal text checkpoint without invalidating the one canonical echo',()=>{
 const courseSessionId='business_daybook_1',courseTemplate=editions.find(e=>e.template.sessionId===courseSessionId).template
 const question=courseTemplate.fields[0].question.ru
 const input={locale:'ru',courseSessionId,courseTemplate,courseScenarioVersion:courseTemplate.schemaVersion,decidedFieldIds:[],
  openingHistory:['да','Анна','цель','спокойно','да'],message:'Выручка от новых заказов в ноябре выросла на четверть.',
  turns:[{role:'assistant',content:'Вы заметили, что доля новых заказов уменьшилась. '+question}]}
 const d=coachSessionDirective(input,buildCoachBehaviorPolicy('mira',{},'ru'))
 const echo=checkpointConfirmation(question,input.message,'ru')
 const parse=message=>parseConversationalCoachReply(JSON.stringify({message}),input,d.methodId,d.stage)
 assert.equal(enforceCoachSessionDirective(parse(echo),d).message,echo)
 assert.throws(()=>parse(echo+' Начинаем?'),/RESPONSE_INVALID/)
 input.turns[0].content='Начинаем? '+question
 assert.throws(()=>parse(echo),/RESPONSE_INVALID/)
})

import {courseStageFocus,courseQuestionOutOfOrder,coachCourseProtocolGuidance} from '../lib/coaching/coach-course-protocol-schema.mjs'
import {THEMATIC_EXPANDED_VERSION} from '../lib/coaching/session-blueprint.mjs'
const thematicTemplates=authoredProtocolTemplates().filter(e=>e.current&&e.template.schemaVersion===THEMATIC_EXPANDED_VERSION).map(e=>e.template)
test('all linear thematic editions follow authored stages, independent of Studio row order and locale',t=>{
 let checks=0
 for(const template of thematicTemplates)for(const locale of ['ru','en','es']){
  const courseTemplate={...template,fields:[...template.fields].reverse()}
  const input={locale,courseSessionId:template.sessionId,courseScenarioVersion:template.schemaVersion,courseTemplate,decidedFieldIds:[]}
  const ordered=template.stages.flatMap(s=>template.fields.filter(f=>f.stageId===s.id))
  assert.ok(ordered.length)
  const prompt=coachCourseProtocolGuidance(template.sessionId,locale,template.schemaVersion,undefined,courseTemplate)
  let cursor=-1
  for(const field of ordered){
   const index=prompt.indexOf('['+field.stageId+' / '+field.id+'] '+field.question[locale])
   assert.ok(index>cursor,template.sessionId+' '+field.id)
   cursor=index
   const courseStage=courseStageFocus(input)
   assert.deepEqual(courseStage,{stageId:field.stageId,fieldId:field.id})
   const d={...input,courseStage}
   for(const option of ordered){
    const decided=input.decidedFieldIds.includes(option.id)
    assert.equal(courseQuestionOutOfOrder(d,option.question[locale]),decided||option.stageId!==field.stageId)
    checks++
   }
   assert.equal(courseQuestionOutOfOrder(d,'What about that moment stood out to you?'),false)
   input.decidedFieldIds.push(field.id)
  }
  assert.deepEqual(courseStageFocus(input),{allReviewed:true})
  input.decidedFieldIds.splice(0,1)
  assert.equal(courseStageFocus(input).fieldId,ordered[0].id)
  assert.equal(courseStageFocus({...input,decidedFieldIds:undefined}),null)
  assert.equal(courseStageFocus({...input,courseTemplate:{...template,sessionId:'different'}}),null)
 }
 assert.ok(checks>0)
 t.diagnostic(thematicTemplates.length+' editions, '+checks+' localized question comparisons')
})
test('ordinary coaching and Tarot keep natural wording but never confirm a jumped stage, including a trailing card invitation',()=>{
 for(const courseSessionId of ['life_direction','actions_steps','module_tarot_session_v1']){
  const courseTemplate=thematicTemplates.find(t=>t.sessionId===courseSessionId)
  const [first,second,,later]=courseTemplate.fields
  const spoken=later.question.ru
  const body=request('mira','ru','Я обычно начинаю с короткой прогулки.',{
   courseSessionId,courseScenarioVersion:courseTemplate.schemaVersion,
   openingHistory:['да','Анна','цель','спокойно','да'],elapsedSeconds:875,
   turns:[{role:'user',content:'Я часто гуляю на свежем воздухе.'},{role:'assistant',content:spoken}]})
  const pinned={courseTemplate,decidedFieldIds:[first.id]}
  const live=geminiFreeLiveCheckpoint(body,pinned)
  assert.ok(live.scenarioSignal.codes.includes('possible_off_stage_question'))
  assert.ok(live.backgroundAccent.includes(second.id))
  assert.ok(live.guidance.includes(second.id))
  for(const text of [body.message,spoken,'Ask exactly this confirmation','Session phase:'])assert.ok(!live.guidance.includes(text))
  const policy=buildCoachBehaviorPolicy('mira',{},'ru')
  const input={...body,...pinned}
  const d=coachSessionDirective(input,policy)
  assert.equal(d.businessStage,undefined)
  assert.equal(d.courseStage.fieldId,second.id)
  const reflect='Вы начинаете с недолгой прогулки.'
  const deliver=q=>enforceCoachSessionDirective({mode:'ai',message:reflect+' '+q},d).message
  assert.equal(deliver(spoken),reflect)
  assert.equal(deliver(first.question.ru),reflect)
  const followUp='Что для вас особенно важно в этих минутах?'
  assert.equal(deliver(followUp),reflect+' '+followUp)
  const echo=checkpointConfirmation(spoken,body.message,'ru')
  assert.throws(()=>enforceCoachSessionDirective(parseConversationalCoachReply(JSON.stringify({message:echo}),input,d.methodId,d.stage),d),/RESPONSE_INVALID/)
  for(const change of [{message:'Просто выслушай меня.'},{message:'Что вы имеете в виду?'},{openingHistory:[]},{elapsedSeconds:1150}]){
   assert.equal(coachSessionDirective({...input,...change},policy).courseStage,undefined)
  }
  assert.deepEqual(pinned.decidedFieldIds,[first.id])
 }
})

test('a Tarot checkpoint without its trailing invitation still belongs to the authored stage in text and Live',()=>{
 const courseSessionId='module_tarot_session_v1'
 const courseTemplate=thematicTemplates.find(t=>t.sessionId===courseSessionId)
 const [first,goal,spread,cards]=courseTemplate.fields
 for(const [locale,openingHistory,prior,message,reflection] of [
  ['ru',['да','Анна','цель','спокойно','да'],'Я хочу разобраться с работой.','Я хочу изменить отношение к работе.','Вы упомянули «работу».'],
  ['en',['yes','Anna','goal','calm','yes'],'I would like to understand more about my work.','I want to change my attitude towards work.','Your work is important to you.'],
  ['es',['sí','Ana','meta','tranquila','sí'],'Quiero entender mi trabajo.','Quiero cambiar mi actitud hacia el trabajo.','Quieres entender tu trabajo.']
 ]){
  const body=request('mira',locale,message,{courseSessionId,courseScenarioVersion:courseTemplate.schemaVersion,
   openingHistory,elapsedSeconds:875,turns:[{role:'user',content:prior},{role:'assistant',content:first.question[locale]}]})
  const pinned={courseTemplate,decidedFieldIds:[first.id]}
  const input={...body,...pinned}
  const d=coachSessionDirective(input,buildCoachBehaviorPolicy('mira',{},locale))
  assert.equal(d.courseStage.fieldId,goal.id)
  const deliver=message=>enforceCoachSessionDirective(parseConversationalCoachReply(JSON.stringify({message}),input,d.methodId,d.stage),d).message
  const allowed=reflection+' '+goal.question[locale]
  assert.equal(deliver(allowed),allowed)
  for(const field of [spread,cards]){
   const full=field.question[locale]
   const question=full.slice(0,full.indexOf('?')+1)
   assert.ok(question&&question!==full)
   for(const spoken of [question,full]){
    const content=reflection+' '+spoken
    assert.equal(deliver(content),reflection)
    const live=geminiFreeLiveCheckpoint({...body,turns:[body.turns[0],{role:'assistant',content}]},pinned)
    assert.ok(live.scenarioSignal.codes.includes('possible_off_stage_question'))
    assert.ok(live.backgroundAccent.includes(goal.id))
   }
  }
  assert.deepEqual(pinned.decidedFieldIds,[first.id])
 }
})

import {coachOpeningProgress,coachOpeningProtocolSnapshot} from '../lib/coaching/coach-opening-protocol.mjs'
import {processCoachDraftReview,currentCoachDraftReview,normalizeMyCoachDraft} from '../lib/personal-coaching/protocol-draft.mjs'
import {coachCourseProtocolRows,courseStageHint} from '../lib/coaching/coach-course-protocol-schema.mjs'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
// Run the real Director reader with only the database row and decryption
// boundary stubbed. The review reducer, schema and projection are unchanged.
const draftStore=readFileSync(new URL('../lib/app/my-coach-protocol-drafts.js',import.meta.url),'utf8')
const readDecisions=runInNewContext('('+draftStore.slice(draftStore.indexOf('async function readDirectThematicDecisionIds'),draftStore.indexOf('export function lockedCoachDraftValue')).trim()+')',{
 lockCoachDraft:async draft=>draft&&{state:'active',draft},unpack:row=>row.draft,
 currentCoachDraftReview,coachCourseProtocolRows,conflict:()=>Error('DRAFT_CONFLICT')
})
test('missing draft or review never means zero decisions, including Business and direct Gemini setup',async()=>{
 for(const courseSessionId of ['business_daybook_1','life_direction']){
  const courseTemplate=thematicTemplates.find(t=>t.sessionId===courseSessionId)
  const locale='ru',personaId='mira',courseScenarioVersion=courseTemplate.schemaVersion
  const query=value=>readDecisions(value,null,null,courseSessionId,'synthetic',courseTemplate)
  await assert.rejects(query({courseSessionId:'other'}),/DRAFT_CONFLICT/)
  for(const value of [null,{courseSessionId,protocol:{turns:[]}}]){
   const decidedFieldIds=await query(value)
   assert.equal(decidedFieldIds,undefined)
   const pinned={courseTemplate,decidedFieldIds}
   const body={courseSessionId,courseScenarioVersion,personaId,locale,settings:{},consent:true,voiceConsent:true,trainingUseConsent:true}
   const start=normalizeGeminiFreeLiveStart({...body,voiceName:lockedCoachSessionVoice(personaId,locale)},pinned)
   const prompt=geminiFreeLiveSetup(start).systemInstruction.parts[0].text
   assert.ok(prompt.includes(courseTemplate.fields[0].question[locale]))
   const input={...body,openingHistory:['да','Анна','цель','спокойно','да'],message:'Я обычно начинаю с короткой прогулки.',turns:[]}
   assert.equal(coachSessionDirective({...input,...pinned},buildCoachBehaviorPolicy(personaId,{},locale)).courseStage,undefined)
   assert.equal(geminiFreeLiveCheckpoint(input,pinned).backgroundAccent,null)
  }
 }
})
test('a fresh assent suppresses repetition while the draft catches up and only a settled review unlocks the next stage',async()=>{
 const courseSessionId='life_direction',courseTemplate=thematicTemplates.find(t=>t.sessionId===courseSessionId)
 const [first,next]=courseTemplate.fields
 const personaId='mira',courseScenarioVersion=courseTemplate.schemaVersion
 for(const [locale,history,quote] of [
  ['ru',['Да','Меня зовут Анна','Новая тема','Хочу поработать над целью','Спокойно','Да'],'Я хочу больше времени на прогулки.'],
  ['en',['Yes','My name is Anna','New topic','I want to work on a goal','Calm','Yes'],'I want more time for walks.'],
  ['es',['Sí','Me llamo Ana','Un tema nuevo','Quiero trabajar en una meta','Tranquila','Sí'],'Quiero más tiempo para pasear.']
 ]){
  const canonical=first.question[locale],yes=history.at(-1)
  const opening=coachOpeningProtocolSnapshot(coachOpeningProgress({turns:history,locale,personaId}))
  const context={locale,courseSessionId,courseScenarioVersion,courseTemplate,openingHistory:history}
  const exchange=[{role:'assistant',content:canonical},{role:'user',content:quote},
   {role:'assistant',content:checkpointConfirmation(canonical,quote,locale)},{role:'user',content:yes},
   {role:'assistant',content:next.question[locale]}]
  let previous
  for(let i=1;i<=exchange.length;i++){
   const turns=[...history.map(content=>({role:'user',content})),...exchange.slice(0,i)]
   if(turns.at(-1).role==='user')turns[turns.length-1]={...turns.at(-1),unanswered:true}
   const protocol={id:'11111111-1111-4111-8111-111111111111',personaId,locale,courseSessionId,courseScenarioVersion,
    startedAt:'2026-11-19T20:00:00.000Z',completedAt:'2026-11-19T20:03:00.000Z',durationSeconds:180,
    goal:'',clientSummary:'',clientNextStep:'',turnLayout:'chronological',opening,turns}
   const value=normalizeMyCoachDraft({courseSessionId,protocol},courseTemplate)
   previous=processCoachDraftReview(value,courseTemplate,{previous,revision:i})
   const decidedFieldIds=await readDecisions(previous,null,null,courseSessionId,protocol.id,courseTemplate)
   assert.deepEqual(decidedFieldIds,i===5?[first.id]:[])
   assert.equal(courseStageFocus({...context,decidedFieldIds}).fieldId,i===5?next.id:first.id)
   if(i!==4)continue
   const awaiting={...context,decidedFieldIds,message:yes,turns:exchange.slice(0,3)}
   const d=coachSessionDirective(awaiting,buildCoachBehaviorPolicy(personaId,{},locale))
   assert.equal(d.courseStage.fieldId,first.id)
   assert.equal(d.courseStage.recentReply,true)
   assert.match(courseStageHint(d),/Do not repeat the question/)
   assert.equal(courseQuestionOutOfOrder(d,canonical),true)
   assert.equal(courseQuestionOutOfOrder(d,next.question[locale]),true)
   assert.equal(courseStageFocus({...awaiting,turns:exchange,message:quote}).recentReply,true)
   for(const invalid of [{interrupted:true},{recognitionUncertain:true},{content:'Different echo'}]){
    const modified=awaiting.turns.map((row,n)=>n===2?{...row,...invalid}:row)
    assert.equal(courseStageFocus({...awaiting,turns:modified}).recentReply,undefined)
   }
  }
 }
})
