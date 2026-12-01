// Localize one immutable registry version; the domain reducer continues to enforce
// the safety, evidence and timebox rules of its pinned schema.
import {acquaintanceScenario} from './coach-acquaintance.mjs'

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
