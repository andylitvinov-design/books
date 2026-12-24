import {clarityPlaybackRelease} from './clarity-dialogue-scope.mjs'
import {resolveSessionContract} from './coach-course-protocol-schema.mjs'
import {geminiLiveDirectorMessage} from './gemini-live-transport.mjs'

// This is a structural projection of an already owner-authorized protocol.
// Never carry quotes, previous questions, scores, names, note IDs or turns.
const VERSION='hh-clarity-resume-progress-v1'
const states=new Set(['filled','skipped','partial','unfilled'])
const record=value=>value!==null&&typeof value==='object'&&!Array.isArray(value)
const exact=(value,keys)=>record(value)&&Object.keys(value).length===keys.length&&keys.every(key=>Object.hasOwn(value,key))
const resolved=field=>field.state==='filled'||field.state==='skipped'
function schemaFor(courseSessionId,dialogueRelease,template){
 const release=clarityPlaybackRelease(courseSessionId,dialogueRelease)
 if(!release)return null
 const contract=resolveSessionContract({entryKind:'course',courseSessionId,dialogueRelease,
  scenarioVersion:release.scenarioVersion,resume:true,locale:'en',template})
 return contract.kind==='course-ready'?contract.schema:null
}

export function createClarityResumeProgress({courseSessionId,dialogueRelease,template,rows,pendingFieldId=null}){
 const schema=schemaFor(courseSessionId,dialogueRelease,template)
 if(!schema||!Array.isArray(rows))return null
 const byId=new Map(rows.map(row=>[row?.id,row]))
 if(byId.size!==rows.length||schema.checkpoints.some(field=>!byId.has(field.id)))return null
 const stateFor={confirmed:'filled',skipped_by_client:'skipped',needs_confirmation:'partial',not_explored:'unfilled'}
 const fields=schema.checkpoints.map(field=>({id:field.id,stageId:field.progressStage??null,state:stateFor[byId.get(field.id)?.status]}))
 if(fields.some(field=>!states.has(field.state)))return null
 const pending=fields.find(field=>field.id===pendingFieldId&&!resolved(field))??null
 return {version:VERSION,courseSessionId,dialogueRelease:dialogueRelease??null,fields,pendingFieldId:pending?.id??null}
}

// Validate again at the provider boundary. A trusted caller still cannot
// accidentally serialize a richer private recovery object into this cue.
export function validateClarityResumeProgress(value,{courseSessionId,dialogueRelease,template}={}){
 if(!exact(value,['version','courseSessionId','dialogueRelease','fields','pendingFieldId'])||
  value.version!==VERSION||value.courseSessionId!==courseSessionId||value.dialogueRelease!==(dialogueRelease??null))return null
 const schema=schemaFor(courseSessionId,dialogueRelease,template)
 if(!schema||!Array.isArray(value.fields)||value.fields.length!==schema.checkpoints.length)return null
 for(const [index,field] of value.fields.entries()){
  const original=schema.checkpoints[index]
  if(!exact(field,['id','stageId','state'])||field.id!==original.id||field.stageId!==(original.progressStage??null)||!states.has(field.state))return null
 }
 if(value.pendingFieldId!==null&&!value.fields.some(field=>field.id===value.pendingFieldId&&!resolved(field)))return null
 return {version:VERSION,courseSessionId,dialogueRelease:dialogueRelease??null,
  fields:value.fields.map(({id,stageId,state})=>({id,stageId,state})),pendingFieldId:value.pendingFieldId}
}

export function clarityResumeProgressMessage(value,scope){
 const progress=validateClarityResumeProgress(value,scope)
 if(!progress)return null
 const guidance=[
  'EXPRESS COACHING PROGRESS: '+progress.courseSessionId+'; PENDING_FIELD='+(progress.pendingFieldId??'none')+'. The person chose Continue. Earlier questions and answers are not supplied. Use these recorded states with the locked scenario. Continue the pending field when eligible, otherwise the first eligible unfilled or partial field. Do not repeat filled or skipped informational fields unless explicitly reopened. A partial field is not a confirmed answer.',
  'Earlier consent marks are historical only: retain fresh readiness and separate practice consent gates and all safety conditions. Do not reconstruct, summarize or pretend to remember earlier answers. Use only current actual words for empathy. If no eligible fields remain, acknowledge that recorded checkpoints are covered and offer the appropriate next step without inventing gaps. Never read identifiers aloud. Later time cues do not reset this recorded progress.',
 ]
 // Keep each part within the existing Director size bound. One application
 // turn with non-generating parts cannot replay speech or act as user consent.
 let chunk=''
 for(const {id,stageId,state} of progress.fields){
  const entry=id+'|'+(stageId??'none')+'|'+state+';'
  if(entry.length>500)return null
  if(chunk.length+entry.length>500){guidance.push('FIELD|STAGE|STATE: '+chunk);chunk=''}
  chunk+=entry
 }
 if(chunk)guidance.push('FIELD|STAGE|STATE: '+chunk)
 const parts=guidance.flatMap(text=>geminiLiveDirectorMessage(text).clientContent.turns[0].parts)
 return {clientContent:{turns:[{role:'user',parts}],turnComplete:false}}
}
