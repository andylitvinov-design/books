// Localize one immutable registry version; the domain reducer continues to enforce
// the safety, evidence and timebox rules of its pinned schema.
import {acquaintanceScenario,COACH_ACQUAINTANCE_ID,COACH_ACQUAINTANCE_SCENARIO_VERSION} from './coach-acquaintance.mjs'

import {ACQUAINTANCE_V5_SCENARIO_VERSION} from './acquaintance-v5-scenario.mjs'

export function acquaintanceArchiveScenario(protocol,locale,edition){
 if(!protocol)return null
 const schemaVersion=protocol.scenarioVersion??'hh-coach-acquaintance-v3'
 if(protocol.templateVersion!==undefined){
  return edition?.id===COACH_ACQUAINTANCE_ID&&edition.locale===locale&&edition.version===schemaVersion&&
   edition.templateVersion===protocol.templateVersion?edition:null
 }
 const historicalVersions=['hh-coach-acquaintance-v3','hh-coach-acquaintance-v4',COACH_ACQUAINTANCE_SCENARIO_VERSION,ACQUAINTANCE_V5_SCENARIO_VERSION]
 return historicalVersions.includes(schemaVersion)?acquaintanceScenario(locale,schemaVersion):null
}

export function acquaintanceTemplateView(template,locale){
 const schema=acquaintanceScenario(locale,template.schemaVersion)
 if(template.sessionId!==schema.id||template.programType!=='coaching'||template.releaseId!==''||
   template.durationSeconds!==schema.targetSeconds)throw Error('ACQUAINTANCE_TEMPLATE_MISMATCH')
 const stages=template.stages.map((stage,i)=>{
  const authored=schema.stages[i]
  if(!authored||stage.id!==authored.id||stage.from!==authored.start||stage.to!==authored.end)throw Error('ACQUAINTANCE_STAGE_MISMATCH')
  return {...authored,title:stage.label[locale]}
 })
 const questions=template.fields.flatMap(field=>[
  {id:field.questionId,text:field.question},...(field.additionalQuestions||[]),
 ].map(q=>{
  const authored=schema.questions.find(row=>row.id===q.id)
  if(!authored||authored.field!==field.id||!stages.find(stage=>stage.id===field.stageId)?.fields.includes(field.id))
   throw Error('ACQUAINTANCE_FIELD_MISMATCH')
  if(typeof q.text?.[locale]!=='string'||!q.text[locale].trim())throw Error('ACQUAINTANCE_QUESTION_MISSING')
  return {...authored,label:field.label[locale],question:q.text[locale]}
 }))
 if(stages.length!==schema.stages.length||questions.length!==schema.questions.length||
   new Set(questions.map(q=>q.id)).size!==questions.length)throw Error('ACQUAINTANCE_TEMPLATE_INCOMPLETE')
 return {...schema,templateVersion:template.templateVersion,version:template.schemaVersion,
  title:template.title[locale],stages,questions}
}
