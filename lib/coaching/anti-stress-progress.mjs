// A read-only projection from the exact owner-scoped protocol response.
import {antiStressScenario,MY_GROUND_TEMPLATE_VERSION} from './anti-stress-course.mjs'
import {coachGroupTone} from './coach-session-stage-view.mjs'
const validValue=(f,v)=>f.kind==='rating'?Number.isInteger(v)&&v>=0&&v<=10:f.kind==='choice'?f.choices.includes(v):typeof v==='string'&&v.trim().length>0&&v.length<=2000
const bindingMatches=(b,selection,scenario)=>Boolean(b&&b.programType==='therapy'&&b.courseRunId===selection.runId&&b.protocolId===selection.protocolId&&b.sessionId===selection.sessionId&&b.scenarioVersion===scenario.version)
export function antiStressProgressProjection({selection,locale='en',data=null,elapsedMs=0}={}){
 const template=data?.protocol?.template??selection?.template
 const declared=data?.binding?.templateVersion
 if(declared!==undefined&&(template?.templateVersion!==declared||data.protocol?.binding?.templateVersion!==declared)||
    selection?.expectedTemplateVersion!==undefined&&selection.expectedTemplateVersion!==template?.templateVersion)return null
 const version=selection?.scenarioVersion??data?.binding?.scenarioVersion??template?.schemaVersion
 const scenario=antiStressScenario(selection?.sessionId,locale,{version,template})
 if(!scenario||!Number.isSafeInteger(elapsedMs)||elapsedMs<0||elapsedMs>scenario.durationSeconds*1000)return null
 const preview=(template||scenario.version===MY_GROUND_TEMPLATE_VERSION)&&selection.runId===null&&selection.protocolId===null&&data===null&&elapsedMs===0
 const bound=typeof selection.runId==='string'&&selection.runId&&typeof selection.protocolId==='string'&&selection.protocolId&&selection.runId!==selection.protocolId
 if(!preview&&!bound)return null
 let rows=null,revision=null,contactConfirmed=false
 if(data!==null){
  const supplied=data.protocol?.rows
  const day=data.run?.days?.[scenario.number-1]
  if(!bindingMatches(data.binding,selection,scenario)||!bindingMatches(data.protocol?.binding,selection,scenario)||data.run?.id!==selection.runId||data.run?.programType!=='therapy'||day?.protocolId!==selection.protocolId||day.sessionId!==selection.sessionId||!Number.isSafeInteger(data.reviewRevision)||data.reviewRevision<0||!Array.isArray(supplied)||supplied.length!==scenario.fields.length)return null
  rows=new Map()
  for(const f of scenario.fields){
   const matches=supplied.filter(r=>r?.fieldId===f.id)
   const r=matches.length===1?matches[0]:null
   if(!r||r.stage!==f.stage||r.question!==f.question||r.label!==f.label||!['confirmed','skipped','needs_confirmation','not_explored'].includes(r.status))return null
   if(r.status==='confirmed'&&(!validValue(f,r.value)||typeof r.evidenceId!=='string'||!r.evidenceId.trim()||data.reviewRevision===0))return null
   if(r.status!=='confirmed'&&r.value!==null)return null
   if(r.status==='skipped'&&(typeof r.evidenceId!=='string'||!r.evidenceId.trim()||data.reviewRevision===0))return null
   rows.set(f.id,r)
  }
  revision=data.reviewRevision
  // The existing authenticated run binding is derived from the validated
  // clock's explicit start event, not from the display timer or a questionnaire.
  const time=data.binding.time,protocolTime=data.protocol.binding.time
  contactConfirmed=Boolean(time&&protocolTime&&['active','paused','time_limit'].includes(time.status)&&time.status===day.status&&protocolTime.status===time.status&&Number.isSafeInteger(day.elapsedMs)&&day.elapsedMs>=0&&day.elapsedMs<=900000&&time.elapsedSeconds===Math.floor(day.elapsedMs/1000)&&protocolTime.elapsedSeconds===time.elapsedSeconds&&time.remainingSeconds===900-time.elapsedSeconds&&protocolTime.remainingSeconds===time.remainingSeconds&&(time.status==='time_limit')===(day.elapsedMs===900000))
 }
 const groups=scenario.stages.map(stage=>{
  const children=scenario.fields.filter(f=>f.stage===stage.id).map(f=>rows?.get(f.id)||{fieldId:f.id,stage:f.stage,label:f.label,question:f.question,status:'unavailable',value:null})
  const confirmed=children.filter(r=>r.status==='confirmed').length
  const pending=children.filter(r=>r.status==='needs_confirmation').length
  const skipped=children.filter(r=>r.status==='skipped').length
  const total=children.length
  if(stage.id==='contact'&&!total)return {id:stage.id,label:stage.label,children,total:1,confirmed:contactConfirmed?1:0,pending:0,skipped:0,contactConfirmed,tone:contactConfirmed?'green':'gray'}
  return {id:stage.id,label:stage.label,children,total,confirmed,pending,skipped,...(stage.id==='contact'?{contactConfirmed}:{}),tone:coachGroupTone({total,confirmed,recorded:confirmed,touched:pending+skipped})}
 })
 return {scenarioVersion:scenario.version,sessionId:scenario.sessionId,revision,available:rows!==null,groups,minuteDots:scenario.minuteDots,elapsedMinutes:Math.floor(elapsedMs/60000)}
}
