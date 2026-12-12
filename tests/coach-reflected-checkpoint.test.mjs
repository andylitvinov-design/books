import test from 'node:test'
import assert from 'node:assert/strict'
import {geminiFreeLiveCheckpoint} from '../lib/coaching/gemini-live-free.mjs'
import {buildCoachBehaviorPolicy} from '../lib/coaching/persona-registry.mjs'
import {coachSessionDirective,enforceCoachSessionDirective} from '../lib/coaching/coach-session-director.mjs'
import {parseConversationalCoachReply} from '../lib/coaching/conversational-persona.mjs'
import {authoredProtocolTemplates} from '../lib/coaching/protocol-template-seed.mjs'
import {THEMATIC_EXPANDED_VERSION} from '../lib/coaching/session-blueprint.mjs'
import {checkpointClarification,checkpointConfirmation,checkpointConfirmedTranscriptQuestion} from '../lib/coaching/coach-course-question-binding.mjs'
import {businessStageFocus,coachCourseCheckpointGuidance,resolveCoachDialogueCourseContract} from '../lib/coaching/coach-course-protocol-schema.mjs'

const templates=authoredProtocolTemplates().filter(e=>e.current&&e.template.schemaVersion===THEMATIC_EXPANDED_VERSION).map(e=>e.template)
const opening={completed:true,answers:{focus:{kind:'goal'}}}
const samples={
 ru:['Вы заметили, как изменился спрос. ','Выручка выросла на четверть.'],
 en:['You noticed a shift in demand. ','Sales went up by a quarter.'],
 es:['Has notado un cambio en la demanda. ','Las ventas subieron un cuarto.']
}
const context=(courseTemplate,locale,decidedFieldIds=[])=>{
 const directive={courseTemplate,locale,courseSessionId:courseTemplate.sessionId,courseScenarioVersion:courseTemplate.schemaVersion,decidedFieldIds,conversationAct:'substantive_reply'}
 return {...directive,businessStage:businessStageFocus(directive)}
}
const hint=(d,content,flags={},answer=samples[d.locale][1])=>coachCourseCheckpointGuidance(d.courseSessionId,d.locale,opening,d,[{role:'assistant',content,...flags}],answer)

test('Live keeps the same eligible thematic checkpoint after a reflection, including a published clarification',t=>{
 let cases=0
 for(const course of templates)for(const [locale,[prefix]] of Object.entries(samples)){
  const {schema}=resolveCoachDialogueCourseContract(course.sessionId,locale,course.schemaVersion,undefined,course)
  const decided=[]
  for(const field of schema.checkpoints){
   const d=context(course,locale,[...decided])
   for(const question of [field.question,checkpointClarification(field,locale)]){
    if(checkpointConfirmedTranscriptQuestion(field,locale,prefix+question)!==question)continue
    const direct=hint(d,question)
    assert.match(direct,/Current field:/)
    assert.equal(hint(d,prefix+question),direct,course.sessionId+' '+locale+' '+field.id)
    cases++
   }
   decided.push(field.id)
  }
 }
 assert.ok(cases>0)
 t.diagnostic(cases+' localized question and clarification checks')
})

const course=templates.find(t=>t.sessionId==='business_daybook_1')
const [first,method,later]=course.fields
const [prefix,answer]=samples.ru
test('Business Live asks for confirmation of the question only, without repeating the reflection or marking a decision',()=>{
 const pinned={courseTemplate:course,decidedFieldIds:[]}
 const body={personaId:'mira',locale:'ru',message:answer,settings:{},consent:true,voiceConsent:true,trainingUseConsent:true,
  openingHistory:['да','Анна','цель','спокойно','да'],elapsedSeconds:510,courseSessionId:course.sessionId,courseScenarioVersion:course.schemaVersion,
  turns:[{role:'user',content:'Обсудим выручку за этот год.'},{role:'assistant',content:prefix+first.question.ru}]}
 const result=geminiFreeLiveCheckpoint(body,pinned)
 assert.ok(result.guidance.includes(checkpointConfirmation(first.question.ru,answer,'ru')))
 assert.ok(!result.guidance.includes(prefix))
 assert.equal(result.backgroundAccent,null)
 assert.deepEqual(pinned.decidedFieldIds,[])
})
test('a reflection never unlocks a later, decided, method-only, interrupted, unclear or ambiguous checkpoint',()=>{
 const d=context(course,'ru'),q=first.question.ru
 for(const invalid of ['«'+q+'»','Например. '+q,'Ещё вопрос? '+q,prefix+q+' Ещё вопрос?',prefix+'А почему?',prefix+later.question.ru,'Уточню тот же вопрос. '+later.question.ru])
  assert.doesNotMatch(hint(d,invalid),/Current field:/)
 for(const flags of [{interrupted:true},{unanswered:true},{interim:true},{recognitionUncertain:true},{final:false},{rejected:true},{requestedSavedContext:true},{privateGreetingPrefix:true}])
  assert.doesNotMatch(hint(d,prefix+q,flags),/Current field:/)
 const next=context(course,'ru',[first.id])
 for(const field of [first,method])assert.doesNotMatch(hint(next,prefix+field.question.ru),/Current field:/)
 for(const reply of ['Да','Пропустим','Не знаю','Повторите вопрос','Что вы имеете в виду?','Длинный ответ '.repeat(12)])
  assert.doesNotMatch(hint(d,prefix+q,{},reply),/Ask exactly this confirmation/)
 const duplicate=structuredClone(course)
 duplicate.fields[2].question.ru=q
 assert.doesNotMatch(hint(context(duplicate,'ru'),prefix+q),/Current field:/)
})
test('a confirmation of a published clarification obeys the same business stage in text',()=>{
 const {schema}=resolveCoachDialogueCourseContract(course.sessionId,'ru',course.schemaVersion,undefined,course)
 const deliver=field=>{
  const question=checkpointClarification(field,'ru')
  const input={...context(course,'ru'),openingHistory:['да','Анна','цель','спокойно','да'],message:answer,
   turns:[{role:'assistant',content:prefix+question}]}
  const d=coachSessionDirective(input,buildCoachBehaviorPolicy('mira',{},'ru'))
  const message=checkpointConfirmation(question,answer,'ru')
  const reply=parseConversationalCoachReply(JSON.stringify({message}),input,d.methodId,d.stage)
  return enforceCoachSessionDirective(reply,d).message
 }
 assert.match(deliver(schema.checkpoints[0]),/На вопрос «Уточню тот же вопрос/)
 assert.throws(()=>deliver(schema.checkpoints[2]),/RESPONSE_INVALID/)
})
