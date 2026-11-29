import {acquaintanceScenario} from './coach-acquaintance.mjs'
import {acquaintanceV5LegacyBindings} from './acquaintance-v5-migration.mjs'
import {ACQUAINTANCE_V5_SCENARIO_VERSION} from './acquaintance-v5-scenario.mjs'

const legacyBindings=acquaintanceV5LegacyBindings()
const protectedStatuses=new Set(['cleared','deleted','blocked','withheld','skipped'])

export function acquaintanceV5Coverage({profile,protocol,skipped=[],reuseProfile=true,locale='en'}={}){
 const {questions}=acquaintanceScenario(locale,ACQUAINTANCE_V5_SCENARIO_VERSION)
 const topics=questions.filter(q=>q.id.endsWith('.1'))
 return topics.map(topic=>{
  const fields=profile?.fields||{}
  const entry=fields[topic.field]
  const matching=legacyBindings.filter(row=>row.topicId===topic.topicId)
  const skippedTopic=skipped.includes(topic.field)||matching.some(row=>row.coverage==='equivalent'&&skipped.includes(row.field))
  if(skippedTopic)return {id:topic.topicId,field:topic.field,status:'skipped'}
  if(protectedStatuses.has(entry?.status))return {id:topic.topicId,field:topic.field,status:'private'}
  const latest=protocol?.answers?.findLast(row=>row.field===topic.field)?.status
  let status='unknown'
  if(latest==='confirmed_by_client'||(reuseProfile&&entry?.status==='confirmed'))status='confirmed'
  else if(latest==='needs_review')status='pending'
  else if(latest==='skipped_by_client')status='skipped'
  else if(latest==='needs_clarification'||(reuseProfile&&matching.some(row=>row.coverage==='partial'&&fields[row.field]?.status==='confirmed')))status='partial'
  return {id:topic.topicId,field:topic.field,status}
 })
}

export function acquaintanceV5Questions({locale,coverage,issued=[],variant=0}){
 const {questions}=acquaintanceScenario(locale,ACQUAINTANCE_V5_SCENARIO_VERSION)
 const eligible=new Set(coverage.filter(topic=>['partial','unknown'].includes(topic.status)).map(topic=>topic.id))
 const asked=new Set(questions.filter(q=>issued.includes(q.id)).map(q=>q.topicId))
 return questions.filter(q=>eligible.has(q.topicId)&&!asked.has(q.topicId)&&q.id.endsWith('.'+(variant%3+1)))
}
