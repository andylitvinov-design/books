// Optional same-browser recovery for the existing authored renderer. This is
// presentation state in the shared encrypted outbox, never a second protocol,
// provider permission or a server draft. Final archives keep their own consent.
import {createEncryptedCoachOutbox} from '../personal-coaching/encrypted-coach-outbox.mjs'
import {getScenarioModule} from './scenario-module-catalog.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from './public-persona-ids.mjs'
import {dreamLocalAnswerValid} from './new-year-dream-local.mjs'

const VERSION='hh-interactive-guided-progress-v1'
const fail=()=>Object.assign(Error('GUIDED_PROGRESS_INVALID'),{code:'GUIDED_PROGRESS_INVALID'})
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu
const validDate=value=>typeof value==='string'&&value.length<=30&&Number.isFinite(Date.parse(value))
const keys=['version','scenarioId','release','personaId','locale','id','startedAt','updatedAt','elapsedSeconds','stepId','turns','input','candidate','stopped','completedAt']
const identity=value=>JSON.stringify([value.id,value.scenarioId,value.release,value.personaId,value.locale])
const scopeMatches=(value,scope)=>['scenarioId','release','personaId','locale'].every(key=>value?.[key]===scope?.[key])
export const guidedProgressOutbox=()=>createEncryptedCoachOutbox({namespace:'interactive-guided-progress-v1',maxEntries:64,maxBytes:140000})

export function normalizeGuidedProgress(value,scope){
 const definition=getScenarioModule(scope?.scenarioId)
 if(!definition||definition.release!==scope.release||!PUBLIC_COACH_PERSONA_IDS.includes(scope.personaId)||!['ru','en','es'].includes(scope.locale)||
  !value||Object.keys(value).length!==keys.length||keys.some(key=>!Object.hasOwn(value,key))||value.version!==VERSION||!scopeMatches(value,scope)||
  !uuid.test(value.id)||!validDate(value.startedAt)||!validDate(value.updatedAt)||Date.parse(value.updatedAt)<Date.parse(value.startedAt)||
  !Number.isSafeInteger(value.elapsedSeconds)||value.elapsedSeconds<0||value.elapsedSeconds>7200||typeof value.stopped!=='boolean'||
  typeof value.input!=='string'||value.input.length>1200||value.candidate!==null&&(typeof value.candidate!=='string'||value.candidate.length>1200)||
  !Array.isArray(value.turns)||value.turns.length>512)throw fail()
 for(const turn of value.turns){
  if(!turn||!['assistant','user'].includes(turn.role)||typeof turn.content!=='string'||!turn.content.trim()||turn.content.length>4000||
   Object.keys(turn).some(key=>!['role','content',...(turn.role==='assistant'?['mode']:[])].includes(key))||
   turn.role==='assistant'&&turn.mode!=='offline')throw fail()
 }
 const steps=definition.flow.steps(scope.locale),step=steps.find(item=>item.id===value.stepId)
 if(value.stepId!=='welcome'&&!step||value.candidate!==null&&(!step?.field||!dreamLocalAnswerValid(step.field,value.candidate,scope.locale))||
  (value.input||value.candidate!==null)&&(!step?.field||step.field.kind==='consent')||!definition.flow.derive(value.turns,scope.locale))throw fail()
 if(value.completedAt!==null){
  if(!validDate(value.completedAt)||Date.parse(value.completedAt)<Date.parse(value.startedAt)||value.stepId!=='finish'||!definition.flow.finished(value.turns,scope.locale))throw fail()
  definition.flow.protocol({id:value.id,personaId:value.personaId,locale:value.locale,startedAt:value.startedAt,completedAt:value.completedAt,durationSeconds:value.elapsedSeconds,turns:value.turns})
 }else if(definition.flow.finished(value.turns,scope.locale))throw fail()
 return JSON.parse(JSON.stringify(value))
}

export function guidedProgressSnapshot(scope,value){
 return normalizeGuidedProgress({version:VERSION,...scope,...value},scope)
}

// A navigation choice never reauthorizes imagery or starts audio. For a return
// inside the practice, renew consent and grounding before the pending step.
export function guidedProgressResumePlan(value,scope){
 const progress=normalizeGuidedProgress(value,scope),steps=getScenarioModule(scope.scenarioId).flow.steps(scope.locale)
 const index=progress.stepId==='welcome'?0:steps.findIndex(step=>step.id===progress.stepId)
 const permission=steps.findIndex(step=>step.field?.kind==='consent'),returnIndex=steps.findIndex(step=>step.kind==='return')
 const renew=progress.completedAt===null&&!progress.stopped&&index>permission&&index<returnIndex
 return {index:renew?permission:index,welcome:progress.stepId==='welcome',resumeAfterGround:renew?index:null,consent:false,audio:false}
}

export function createGuidedProgressStore({ownerId,scope,outbox=guidedProgressOutbox(),notify=()=>{}}){
 if(typeof ownerId!=='string'||!ownerId)throw fail()
 let allowed=false,tail=Promise.resolve(),closed=false,epoch=0,offered=0,conflicted=false
 const revisions=new Map()
 const conflict=()=>Object.assign(Error('GUIDED_PROGRESS_CONFLICT'),{code:'GUIDED_PROGRESS_CONFLICT'})
 const report=state=>{if(!closed)notify(state)}
 async function entries(){
  const rows=await outbox.list(ownerId)
  return rows.filter(row=>scopeMatches(row.value,scope)).map(row=>{
   const value=normalizeGuidedProgress(row.value,scope)
   if(row.identity!==identity(value)||!Number.isSafeInteger(row.revision)||row.revision<1)throw fail()
   return {...row,value}
  })
 }
 function serialize(action){const job=tail.then(action);tail=job.catch(()=>{});return job}
 return Object.freeze({
  async read(){
   const rows=await entries()
   const attempts=new Map()
   for(const row of rows)if(!attempts.has(row.identity)||attempts.get(row.identity).revision<row.revision)attempts.set(row.identity,row)
   const latest=[...attempts.values()].sort((a,b)=>Date.parse(b.value.updatedAt)-Date.parse(a.value.updatedAt))[0]
   if(!latest)return null
   revisions.set(latest.identity,latest.revision)
   return latest.value
  },
  setConsent(value){allowed=value===true;epoch++;if(!allowed)report('idle')},
  save(value){
   if(!allowed||closed)return Promise.resolve(false)
   if(conflicted){report('conflict');return Promise.reject(conflict())}
   const snapshot=normalizeGuidedProgress(value,scope),ticket=epoch
   const key=identity(snapshot),offer=++offered
   report('pending')
   return serialize(async()=>{
    if(!allowed||closed||ticket!==epoch)return false
    if(conflicted)throw conflict()
    const previousRevision=revisions.get(key)??0,nextRevision=previousRevision+1
    const before=(await entries()).filter(row=>row.identity===key)
    if(Math.max(0,...before.map(row=>row.revision))!==previousRevision)throw conflict()
    const saved=await outbox.stage(ownerId,key,nextRevision,snapshot)
    if(saved.identity!==key||saved.revision!==nextRevision||JSON.stringify(saved.value)!==JSON.stringify(snapshot))throw fail()
    revisions.set(key,nextRevision)
    const after=await entries()
    if(after.some(row=>row.identity===key&&row.revision>saved.revision))throw conflict()
    // A failed new write leaves the previous acknowledged snapshot intact.
    for(const previous of after)if(previous.identity===saved.identity&&previous.revision<saved.revision)await outbox.remove(ownerId,previous)
    if(allowed&&!closed&&ticket===epoch&&offer===offered)report('saved')
    return true
   }).catch(error=>{
    if(['COACH_OUTBOX_CONFLICT','GUIDED_PROGRESS_CONFLICT'].includes(error?.code)||error?.message==='COACH_OUTBOX_CONFLICT')conflicted=true
    report(conflicted?'conflict':'error');throw error
   })
  },
  clear(id){
   if(!uuid.test(id))return Promise.reject(fail())
   return serialize(async()=>{for(const row of await entries())if(row.value.id===id){await outbox.remove(ownerId,row);revisions.delete(row.identity)}})
  },
  flush:()=>tail,
  close(){closed=true;allowed=false;epoch++},
 })
}
