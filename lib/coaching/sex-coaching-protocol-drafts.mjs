// Source-owned Sex Coaching protocol candidates: editorial staging only.
// No published head, AI admission, private data permission or storage access.
// The independent guest runner is unaffected.
import {SEX_COACHING_CURRICULUM_VERSION,SEX_COACHING_PHASES} from './sex-coaching-curriculum.mjs'
import {SEX_GUIDED_VERSION,SEX_GUIDED_IDS,sexGuidedEntry,sexGuidedSchemeKey} from './sex-coaching-guided-catalog.mjs'
import {LOVE_STORIES_TRIAL_ID} from './love-stories-coach-scenarios.mjs'
import {validateProtocolTemplate} from './protocol-template-contract.mjs'

export const SEX_COACHING_PROTOCOL_VARIANT='sex-coaching-individual-v1'
export const SEX_COACHING_PROTOCOL_VERSION=SEX_GUIDED_VERSION+'-protocol-draft-v1'
const L=(en,ru,es)=>({en,ru,es})
const topic='topic_consent',method='method_consent'
const clone=value=>structuredClone(value)
const label={
 topic:L('Permission for this topic (18+)','Согласие на тему (18+)','Permiso para este tema (18+)'),
 review:L('Review your own results','Проверьте свои результаты','Revisa tus resultados'),
 practice:L('Optional neutral exercise','Добровольная нейтральная практика','Ejercicio neutro opcional'),
}
const prompt={
 topic:L('This educational reflection is for adults only. You may skip any question or stop. Would you like to explore this topic?','Эта образовательная рефлексия только для взрослых. Любой вопрос можно пропустить, занятие — остановить. Хотите исследовать эту тему?','Esta reflexión educativa es solo para adultos. Puedes omitir cualquier pregunta o parar. ¿Quieres explorar este tema?'),
 review:L('Are these selected responses and measurements accurate, or would you like to correct or remove something?','Верны ли выбранные вами ответы и оценки, или хотите что-то исправить либо убрать?','¿Son correctas las respuestas y valoraciones que elegiste, o deseas corregir o eliminar algo?'),
}
const F=(id,stageId,kind,label,question,extra={})=>({id,questionId:id,stageId,kind,label:clone(label),question:clone(question),...extra})
const phaseIndex=new Map(SEX_COACHING_PHASES.map(p=>[p.id,p.label]))
const stageIds=['S01','S02','S03','S04','S05','S06']
function stageTimes(scheme){
 const duration=scheme.minutes*60
 if(scheme.trackId==='sex_express')return [0,180,300,780,960,1140,1200]
 if(scheme.trackId==='sensual_awakening')return [0,60,120,360,480,540,600]
 if(scheme.trackId==='sex_pro'||scheme.trackId==='sex_couples')return [0,300,420,1320,1680,1980,2100]
 return [0,...[.10,.20,.25,.80,.92].map(f=>Math.round(duration*f)),duration]
}
export function isSexCoachingReservedSession(id){
 // Reserve source-owned IDs independently of the caller's release/version.
 return typeof id==='string'&&(id===LOVE_STORIES_TRIAL_ID||SEX_GUIDED_IDS.includes(id))
}
function sourceField(q){
 if(q.guidedKind==='measure'){
  const after=q.metric.phase==='after'
  return F(q.id,after?'S05':'S02','rating',q.metric.label,q.prompt,{
   min:0,max:10,optional:true,requiresConsent:topic,dimension:q.metric.id,
   ...(after?{pairedWith:q.id.replace(/_after$/,'_before')}:{}),sourceField:q.id
  })
 }
 if(q.guidedKind==='consent')return F(method,'S04','consent',label.practice,q.prompt,{requiresConsent:topic,sourceField:q.id})
 const practice=q.guidedKind==='practice'
 const stage=practice?'S04':q.guidedKind==='review'?'S05':'S03'
 if(!Array.isArray(q.choices)||!q.choices.length)throw Error('SEX_COACHING_DRAFT_CHOICE_REQUIRED')
 return F(q.id,stage,'choice',q.guidedKind==='reflection'?q.prompt:q.stageTitle,q.prompt,{
  optional:true,requiresConsent:practice?method:topic,sourceField:q.id,
  choices:q.choices.map(c=>c.id),choiceLabels:Object.fromEntries(q.choices.map(c=>[c.id,clone(c.label)]))
 })
}
function draftFor(id){
 const scheme=sexGuidedEntry({start:sexGuidedSchemeKey(id)})?.scheme
 if(!scheme||scheme.scenarioId!==id||scheme.curriculumVersion!==SEX_COACHING_CURRICULUM_VERSION||scheme.guidedVersion!==SEX_GUIDED_VERSION)throw Error('SEX_COACHING_DRAFT_SOURCE_MISSING')
 const times=stageTimes(scheme)
 const fields=[F(topic,'S01','consent',label.topic,prompt.topic),
  ...scheme.questions.map(sourceField),
  F('client_review','S06','review',label.review,prompt.review,{requiresConsent:topic})]
 const stages=stageIds.map((id,i)=>({id,label:clone(phaseIndex.get(id)),from:times[i],to:times[i+1]}))
 const ordered=stages.flatMap(stage=>fields.filter(f=>f.stageId===stage.id))
 if(ordered.length!==fields.length||ordered.length>64||new Set(ordered.map(f=>f.id)).size!==ordered.length||
   scheme.questions.some(q=>!ordered.some(f=>f.sourceField===q.id)))throw Error('SEX_COACHING_DRAFT_COVERAGE')
 for(const after of ordered.filter(f=>f.pairedWith)){
  const before=ordered.find(f=>f.id===after.pairedWith)
  if(!before||before.kind!=='rating'||before.dimension!==after.dimension||JSON.stringify(before.question)!==JSON.stringify(after.question)||
    ordered.indexOf(before)>=ordered.indexOf(after))throw Error('SEX_COACHING_DRAFT_MEASUREMENT_MISMATCH')
 }
 return validateProtocolTemplate({
  programId:scheme.trackId,sessionId:id,variant:SEX_COACHING_PROTOCOL_VARIANT,releaseId:SEX_COACHING_PROTOCOL_VARIANT,
  templateVersion:SEX_COACHING_PROTOCOL_VERSION,schemaVersion:SEX_COACHING_PROTOCOL_VERSION,
  sourceScenarioVersion:SEX_GUIDED_VERSION,curriculumVersion:SEX_COACHING_CURRICULUM_VERSION,
  programType:'coaching',durationSeconds:scheme.minutes*60,minuteDots:scheme.minutes,
  title:clone(scheme.name),practice:clone(scheme.questions.find(q=>q.guidedKind==='practice').guidedPractice),
  continuityStageId:'S00',coachContinuity:'fixed-within-run',resumePolicy:'verified-phase-only',
  requiresSeparateConsent:true,requiresAdultAdmission:true,dataClassification:'sensitive',
  answerPolicy:'explicit-choice-and-rating-only',providerAdmission:'held',scope:'individual-only',
  stages,fields:ordered
 })
}
export function sexCoachingProtocolDraftTemplates(){
 const templates=SEX_GUIDED_IDS.map(draftFor)
 // Every guided session must have exactly one draft, including newly added lessons.
 const ids=new Set(templates.map(t=>t.sessionId))
 if(!ids.size||ids.size!==SEX_GUIDED_IDS.length||SEX_GUIDED_IDS.some(id=>!ids.has(id)))throw Error('SEX_COACHING_DRAFT_INVENTORY')
 return templates
}
