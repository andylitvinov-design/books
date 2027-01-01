import {canonicalJSON} from '../assessments/contracts.js'
import {createEncryptedCoachOutbox} from './encrypted-coach-outbox.mjs'
import {coachProfileDraftRequestV3} from '../coaching/coach-profile-draft-v3.mjs'
import {coachTranscriptQualityFields} from './protocol-quality.mjs'
import {coachProfileArchiveEnvelope} from '../coaching/coach-profile-archive-v3.mjs'

const fail=code=>Object.assign(Error(code),{code})
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu
const copy=value=>JSON.parse(JSON.stringify(value))
export const profileDraftActionOutbox=()=>createEncryptedCoachOutbox({namespace:'private-profile-actions-v1',maxEntries:160,maxBytes:12000})
const sameAction=(a,b)=>{
 const {requestId:ignoreA,revision:revisionA,...left}=a
 const {requestId:ignoreB,revision:revisionB,...right}=b
 return canonicalJSON(left)===canonicalJSON(right)
}
function validate(value){
 coachProfileDraftRequestV3(value?.request)
 const {request,scope}=value
 if(!uuid.test(request.requestId)||!scope||scope.id!==request.id||typeof scope.personaId!=='string'||!scope.personaId||
   typeof scope.activeCoachId!=='string'||!scope.activeCoachId||typeof scope.courseSessionId!=='string'||!['en','ru','es'].includes(scope.locale)||
   !Number.isSafeInteger(scope.traversalStart)||scope.traversalStart<0||
   value.sourceHash!==null&&!/^[a-f0-9]{64}$/u.test(value.sourceHash)||
   !Number.isSafeInteger(value.source?.turnCount)||value.source.turnCount<1||value.source.turnCount>160||
   !Array.isArray(value.supersedes)||value.supersedes.length>160||value.supersedes.some(id=>!uuid.test(id)))throw fail('PROFILE_OUTBOX_INVALID')
 return value
}
async function sourceHash(protocol,step,traversalStart){
 const source=[protocol.id,protocol.personaId,protocol.locale,protocol.methodId??null,protocol.startedAt??null,protocol.courseSessionId??null,protocol.courseScenarioVersion??null,
  protocol.dialogueRelease??null,protocol.templateVersion??null,traversalStart,step??null,
  protocol.turns.map(turn=>({role:turn.role,content:turn.content,...coachTranscriptQualityFields(turn),
   ...(turn.visitId?{visitId:turn.visitId,coachId:turn.coachId,authorPersonaId:turn.authorPersonaId}:{}),
   ...(turn.unanswered===true?{unanswered:true}:{}),...(turn.interrupted===true?{interrupted:true}:{})}))]
 if(!globalThis.crypto?.subtle)return null
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonicalJSON(source)))
 return [...new Uint8Array(digest)].map(byte=>byte.toString(16).padStart(2,'0')).join('')
}
export async function createProfileDraftAction({request,protocol,step=null,activeCoachId,traversalStart=0,supersedes=[]}){
 const frozen=copy({request,protocol,step,activeCoachId,traversalStart,supersedes})
 return validate({request:frozen.request,scope:{id:frozen.protocol.id,personaId:frozen.protocol.personaId,activeCoachId:frozen.activeCoachId,locale:frozen.protocol.locale,
  courseSessionId:frozen.protocol.courseSessionId,traversalStart:frozen.traversalStart},source:{turnCount:frozen.protocol.turns.length,step:frozen.step},
  sourceHash:await sourceHash(frozen.protocol,frozen.step,frozen.traversalStart),supersedes:frozen.supersedes})
}
export async function pendingProfileDraftActions(ownerId,outbox=profileDraftActionOutbox()){
 const operations=await outbox.list(ownerId)
 if(!Array.isArray(operations)||operations.length>160)throw fail('PROFILE_OUTBOX_INVALID')
 for(const op of operations){validate(op.value);if(op.identity!==op.value.request.id||op.revision!==op.value.request.revision)throw fail('PROFILE_OUTBOX_INVALID')}
 return operations
}
export async function discardProfileDraftActions(ownerId,id,outbox=profileDraftActionOutbox()){
 for(const op of await pendingProfileDraftActions(ownerId,outbox))if(op.value.request.id===id)await outbox.remove(ownerId,op)
}
export function profileDraftActionAcknowledged(value,result){
 try{
  validate(value)
  const {request,scope}=value,item=result?.draft,p=item?.protocol
  return result?.requestId===request.requestId&&item?.id===request.id&&Number.isSafeInteger(item.revision)&&
   item.revision>=request.revision+1&&item.revision<=9999&&p?.id===request.id&&p.personaId===scope.personaId&&
   p.locale===scope.locale&&item.courseSessionId===scope.courseSessionId
 }catch{return false}
}
export async function profileDraftArchivedAcknowledged(value,page){
 try{
  validate(value)
  const p=page?.kind==='saved'?page.protocol:null,{scope,request,source}=value
  if(!p||p.id!==scope.id||p.personaId!==scope.personaId||p.locale!==scope.locale||p.courseSessionId!==scope.courseSessionId||
    !Array.isArray(p.turns)||p.turns.length<source.turnCount||!value.sourceHash||
    value.sourceHash!==await sourceHash({...p,turns:p.turns.slice(0,source.turnCount)},source.step,scope.traversalStart))return false
  // These control requests carry no new client text; a finalized owner archive
  // supersedes their pending UI intent without reopening the completed session.
  if(request.action!=='profile-answer')return true
  const archive=coachProfileArchiveEnvelope(p)
  const binding=archive?.value.block.bindings.find(row=>row.questionId===request.questionId&&row.questionTurnId===request.questionTurnId)
  const turn=binding&&p.turns[binding.turnIndex]
  return Boolean(binding&&binding.turnIndex>=source.turnCount&&turn?.role==='user'&&turn.content===request.content.trim()&&turn.recognitionUncertain!==true)
 }catch{return false}
}
async function retireAction(ownerId,value,outbox){
 const ids=new Set([value.request.requestId,...value.supersedes])
 for(const op of await pendingProfileDraftActions(ownerId,outbox))if(op.value.request.id===value.request.id&&
   ids.has(op.value.request.requestId)&&sameAction(op.value.request,value.request))await outbox.remove(ownerId,op)
}
async function bounded(send,request,{signal,timeoutMs=15000}={}){
 const controller=new AbortController(),abort=()=>controller.abort()
 if(signal?.aborted)throw fail('PROFILE_OUTBOX_CANCELLED')
 signal?.addEventListener('abort',abort,{once:true});let timer
 try{return await Promise.race([Promise.resolve().then(()=>send(copy(request),{signal:controller.signal})),new Promise((_,reject)=>{
  controller.signal.addEventListener('abort',()=>reject(fail('PROFILE_OUTBOX_CANCELLED')),{once:true});timer=setTimeout(abort,timeoutMs)
 })])}finally{clearTimeout(timer);signal?.removeEventListener('abort',abort)}
}
export async function sendProfileDraftAction({ownerId,value,send,outbox=profileDraftActionOutbox(),signal,timeoutMs}){
 value=copy(value)
 validate(value)
 try{await outbox.stage(ownerId,value.request.id,value.request.revision,value)}
 catch(error){if(error?.code!=='COACH_OUTBOX_STORAGE')throw error}
 const result=await bounded(send,value.request,{signal,timeoutMs})
 if(!profileDraftActionAcknowledged(value,result))throw fail('PROFILE_ACTION_NOT_ACKNOWLEDGED')
 // Cleanup failure is safe: the same request receipt is readable after later
 // steps and reload, without adding another answer or issuing another prompt.
 try{
  await retireAction(ownerId,value,outbox)
 }catch{/* keep encrypted receipt retry */}
 return result
}
export async function recoverProfileDraftActions({ownerId,send,readPage,outbox=profileDraftActionOutbox(),signal}){
 let recovered=0
 const operations=(await pendingProfileDraftActions(ownerId,outbox)).sort((a,b)=>b.revision-a.revision),retired=new Set()
 for(const op of operations){
  if(retired.has(op.value.request.requestId)||retired.has(op.value.request.id))continue
  if(signal?.aborted)throw fail('PROFILE_OUTBOX_CANCELLED')
  try{
   await sendProfileDraftAction({ownerId,value:op.value,send,outbox,signal});recovered++
   for(const id of op.value.supersedes)retired.add(id)
  }catch(error){
   if(signal?.aborted)throw fail('PROFILE_OUTBOX_CANCELLED')
   if(error?.status===410&&error?.code==='MY_COACH_DRAFT_DISCARDED'){
    await discardProfileDraftActions(ownerId,op.value.request.id,outbox);retired.add(op.value.request.id)
   }else if(readPage&&[409,404].includes(error?.status)){
    try{
     const page=await readPage(op.value.request.id,{signal})
     if(await profileDraftArchivedAcknowledged(op.value,page)){
      await retireAction(ownerId,op.value,outbox);recovered++;for(const id of op.value.supersedes)retired.add(id)
     }
    }catch{/* An absent page is never a deletion receipt. */}
   }
  }
 }
 return {recovered,pending:await pendingProfileDraftActions(ownerId,outbox)}
}
// A new explicit Continue may consume a metadata revision. Rebind only an
// unchanged source/question in the same traversal. Restart or another question
// cannot apply an old answer, even if its text appears superficially plausible.
export async function rebaseProfileDraftAction(value,{protocol,step=null,revision,activeCoachId,traversalStart=0,newRequestId=()=>crypto.randomUUID()}){
 validate(value)
 if(!Number.isSafeInteger(revision)||revision<=value.request.revision||revision>=9999||
  protocol.id!==value.scope.id||protocol.personaId!==value.scope.personaId||protocol.locale!==value.scope.locale||
  protocol.courseSessionId!==value.scope.courseSessionId||activeCoachId!==value.scope.activeCoachId||traversalStart!==value.scope.traversalStart||
  !value.sourceHash||value.sourceHash!==await sourceHash(protocol,step,traversalStart))return null
 return createProfileDraftAction({request:{...value.request,revision,requestId:newRequestId()},protocol,step,activeCoachId,traversalStart,
  supersedes:[...value.supersedes,value.request.requestId]})
}
