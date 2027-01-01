// Serialized, idempotent first-party checkpoints. Durable callers use the
// consented encrypted outbox; legacy pure callers retain the in-memory adapter.
import {createEncryptedCoachOutbox} from './encrypted-coach-outbox.mjs'
import {canonicalJSON} from '../assessments/contracts.js'

export const coachDraftOutbox=()=>createEncryptedCoachOutbox({namespace:'private-protocol-drafts-v1'})
export const coachDraftDiscardOutbox=()=>createEncryptedCoachOutbox({namespace:'private-protocol-discard-intents-v1',maxBytes:1024})
const failure=code=>Object.assign(Error(code),{code})
export function coachDraftOutboxIdentity(value){
 const p=value?.protocol
 if(!p||typeof p.id!=='string'||!p.id||typeof p.personaId!=='string'||!p.personaId||!['en','ru','es'].includes(p.locale))throw failure('DRAFT_OUTBOX_INVALID')
 return JSON.stringify([p.id,p.personaId,p.locale,value.courseSessionId??null,p.courseScenarioVersion??null,p.dialogueRelease??null,p.templateVersion??null])
}
const immutable=value=>JSON.parse(JSON.stringify(value))
const stableKey=value=>{const {completedAt,...stable}=value.protocol;return canonicalJSON([value.courseSessionId,value.privateProfileV3Requested===true,stable])}
const acknowledged=(result,revision,value)=>result?.saved===true&&result.revision===revision&&result.id===value.protocol.id
const deleted=error=>error?.status===410&&['MY_COACH_DRAFT_DISCARDED','JOURNAL_ENTRY_DELETED'].includes(error?.code)
const revoked=error=>[401,403].includes(error?.status)||error?.message==='ACCOUNT_CHANGED'||['ACCOUNT_CHANGED','ACCOUNT_REVOKED','ACCESS_DENIED'].includes(error?.code)
const retryable=error=>{
 if(revoked(error)||deleted(error))return false
 if(Number.isInteger(error?.status))return error.status===408||error.status===429||error.status>=500
 return !/(?:CONFLICT|REVISION|REVOKED|AUTH|SCOPE|INVALID|ACCOUNT|CONSENT|NOT_ACKNOWLEDGED|DISCARD_PENDING|CANCELLED)/u.test(error?.code||'')
}
async function boundedSend(send,revision,value,{signal,timeoutMs=15000}={}){
 const controller=new AbortController(),cancel=()=>controller.abort()
 if(signal?.aborted)throw failure('DRAFT_OUTBOX_CANCELLED')
 signal?.addEventListener('abort',cancel,{once:true})
 let timer
 try{
  return await Promise.race([
   Promise.resolve().then(()=>{
    // Cancellation may occur after queue admission but before this microtask.
    // An already-aborted request must never invoke an old-account sender.
    if(controller.signal.aborted)throw failure('DRAFT_REQUEST_ABORTED')
    return send(revision,value,{signal:controller.signal})
   }),
   new Promise((_,reject)=>{
    controller.signal.addEventListener('abort',()=>reject(failure('DRAFT_REQUEST_ABORTED')),{once:true})
    timer=setTimeout(()=>controller.abort(),timeoutMs)
   }),
  ])
 }finally{clearTimeout(timer);signal?.removeEventListener('abort',cancel)}
}

const discardId=id=>{
 if(typeof id!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu.test(id))throw failure('DRAFT_OUTBOX_INVALID')
 return id
}
const validDiscard=op=>op?.revision===0&&op.identity===discardId(op?.value?.id)&&canonicalJSON(op.value)===canonicalJSON({id:op.identity})

// A structured course step has its own server CAS and cannot be posted as
// an ordinary transcript. Retain only its editable answer in the existing
// encrypted store. Never queue a consent decision or an executable request.
const courseAnswers=()=>createEncryptedCoachOutbox({namespace:'private-course-answers-v1',maxEntries:160,maxBytes:16000})
function answerSource(gate,coachId,traversalStart){
 const p=gate?.protocol,q=gate?.step?.prompt
 if(!p||!q||!['answer','confirm'].includes(q.kind)||!q.id||!q.fieldId||!q.text||!coachId||
    !Number.isSafeInteger(traversalStart)||traversalStart<0||!Number.isSafeInteger(gate.revision)||gate.revision<1||
    gate.step.paused||gate.step.completed||p.turns?.[q.turnIndex]?.role!=='assistant'||p.turns[q.turnIndex].content!==q.text)return null
 return [discardId(p.id),p.startedAt,p.personaId,coachId,p.locale,p.courseSessionId,p.courseScenarioVersion??null,
  p.dialogueRelease??null,p.templateVersion??null,traversalStart,q.id,q.turnIndex,q.fieldId,q.kind,q.text]
}
export async function sendCoachCourseStep({ownerId,gate,coachId,traversalStart,request,send,outbox=courseAnswers(),timeoutMs}){
 if(!ownerId||typeof send!=='function')throw failure('DRAFT_OUTBOX_INVALID')
 const payload=immutable(request)
 if(payload.action==='course-gate-answer'){
  const source=answerSource(gate,coachId,traversalStart)
  if(!source||payload.id!==gate.protocol.id||payload.revision!==gate.revision||payload.promptId!==gate.step.prompt.id||
     typeof payload.content!=='string'||!payload.content.trim()||payload.content.length>900)throw failure('DRAFT_OUTBOX_SCOPE')
  try{await outbox.stage(ownerId,payload.id,payload.revision,{source,content:payload.content})}
  catch(error){if(!['COACH_OUTBOX_STORAGE','COACH_OUTBOX_FULL','COACH_OUTBOX_TOO_LARGE'].includes(error?.code))throw error}
 }
 return boundedSend((_,value,options)=>send(value,options),payload.revision,payload,{timeoutMs})
}
// Only after explicit, authenticated Continue. A changed question, visit or
// coach can never inherit a prior answer. Nothing here sends or approves it.
export async function readCoachCourseAnswer({ownerId,gate,coachId,traversalStart,outbox=courseAnswers()}){
 const source=answerSource(gate,coachId,traversalStart)
 if(!source||!ownerId)return ''
 const op=(await outbox.list(ownerId)).filter(op=>op.identity===gate.protocol.id&&op.revision<=gate.revision&&
  Array.isArray(op.value?.source)&&canonicalJSON(op.value.source)===canonicalJSON(source)).sort((a,b)=>b.revision-a.revision)[0]
 const text=op?.value?.content
 return typeof text==='string'&&text.trim()&&text.length<=900?text:''
}
export async function clearCoachCourseAnswers(ownerId,id,through=Infinity,outbox=courseAnswers()){
 for(const op of await outbox.list(ownerId))if(op.identity===id&&op.revision<=through)await outbox.remove(ownerId,op)
}

async function retireDiscard(ownerId,id,result,intent,operations,outbox,discardOutbox,afterDiscard=()=>{}){
 if(result?.deleted!==true||result.id!==id)throw failure('DRAFT_DISCARD_NOT_ACKNOWLEDGED')
 for(const op of operations)if(op.value?.protocol?.id===id)await outbox.remove(ownerId,op)
 await afterDiscard(id)
 if(intent)await discardOutbox.remove(ownerId,intent)
}
// Cancellation is itself durable. Otherwise a failed DELETE followed by a
// reload could replay the very transcript the owner asked us to discard.
export async function discardCoachDraftOutbox({ownerId,id,sendDiscard,outbox=coachDraftOutbox(),discardOutbox=coachDraftDiscardOutbox(),settleLocal=()=>{},afterDiscard,signal,timeoutMs=15000}){
 discardId(id)
 if(!ownerId||typeof sendDiscard!=='function')throw failure('DRAFT_OUTBOX_INVALID')
 let intent
 try{intent=await discardOutbox.stage(ownerId,id,0,{id})}
 catch(error){if(error?.code!=='COACH_OUTBOX_STORAGE')throw error}
 const result=await boundedSend((_,value,options)=>sendDiscard(value.id,options),0,{id},{signal,timeoutMs})
 await settleLocal()
 const operations=await outbox.list(ownerId).catch(error=>{if(error?.code==='COACH_OUTBOX_STORAGE')return [];throw error})
 await retireDiscard(ownerId,id,result,intent,operations,outbox,discardOutbox,afterDiscard)
 return result
}

// Replay only the verified account's own immutable operations before S00
// discovery or continuation. Conflicts retain the local copy; a failed draft
// never prevents unrelated attempts from reaching their existing server row.
export async function recoverCoachDraftOutbox({ownerId,send,outbox=coachDraftOutbox(),discardOutbox,sendDiscard,afterDiscard,signal,timeoutMs=15000}){
 if(!ownerId||typeof send!=='function')throw failure('DRAFT_OUTBOX_INVALID')
 const operations=await outbox.list(ownerId),blocked=new Set(),seen=new Set(),cancelled=new Set();let recovered=0
 if(!Array.isArray(operations)||operations.length>512)throw failure('DRAFT_OUTBOX_INVALID')
 for(const op of operations){
  if(!Number.isSafeInteger(op.revision)||op.revision<1||op.revision>9999||op.identity!==coachDraftOutboxIdentity(op.value))throw failure('DRAFT_OUTBOX_INVALID')
  const key=JSON.stringify([op.identity,op.revision]);if(seen.has(key))throw failure('DRAFT_OUTBOX_CONFLICT');seen.add(key)
 }
 if(discardOutbox){
  if(typeof sendDiscard!=='function')throw failure('DRAFT_OUTBOX_INVALID')
  const intents=await discardOutbox.list(ownerId)
  if(!Array.isArray(intents)||intents.length>512||intents.some(op=>!validDiscard(op)))throw failure('DRAFT_OUTBOX_INVALID')
  for(const intent of intents){
   if(signal?.aborted)throw failure('DRAFT_OUTBOX_CANCELLED')
   const id=intent.value.id;cancelled.add(id)
   try{
    const result=await boundedSend((_,value,options)=>sendDiscard(value.id,options),0,{id},{signal,timeoutMs})
    await retireDiscard(ownerId,id,result,intent,operations,outbox,discardOutbox,afterDiscard)
   }catch(error){
    if(signal?.aborted)throw failure('DRAFT_OUTBOX_CANCELLED')
    if(revoked(error))throw error // The verified account is no longer authorized; stop every replay.
    blocked.add('discard:'+id)
   }
  }
 }
 for(const op of [...operations].sort((a,b)=>a.identity.localeCompare(b.identity)||a.revision-b.revision)){
  if(signal?.aborted)throw failure('DRAFT_OUTBOX_CANCELLED')
  if(cancelled.has(op.value.protocol.id)||blocked.has(op.identity))continue
  try{
   const result=await boundedSend(send,op.revision,op.value,{signal,timeoutMs})
   if(!acknowledged(result,op.revision,op.value))throw failure('DRAFT_NOT_ACKNOWLEDGED')
   await outbox.remove(ownerId,op);recovered++
  }catch(error){
   if(signal?.aborted)throw failure('DRAFT_OUTBOX_CANCELLED')
   if(revoked(error))throw error // Unlike a record conflict, this affects the entire account.
   // Only a server-confirmed explicit deletion may discard queued text.
   if(error?.code==='MY_COACH_DRAFT_DISCARDED'&&error?.status===410){
    // The server tombstone is scoped to the protocol ID, not a local
    // course/locale/persona identity. Never replay another alias of it.
    const id=op.value.protocol.id
    cancelled.add(id)
    for(const old of operations.filter(item=>item.value.protocol.id===id))await outbox.remove(ownerId,old)
    await afterDiscard?.(id)
   }else blocked.add(op.identity)
  }
 }
 return {recovered,blocked:[...blocked]}
}

function createDurableCoachDraftQueue(send,notify,initialRevision,{ownerId,outbox=coachDraftOutbox(),timeoutMs=15000,schedule=setTimeout,unschedule=clearTimeout}){
 if(typeof ownerId!=='string'||!ownerId)throw failure('DRAFT_OUTBOX_INVALID')
 let ack=initialRevision,closed=false,closedReason=null,running=null,lastKey='',identity=null,retryTimer=null,retryCount=0,rateCooldown=false
 const pending=[],retryDelays=[1500,5000,15000],lifetime=new AbortController()
 const status=value=>notify(value,ack)
 const cancelRetry=()=>{if(retryTimer!==null)unschedule(retryTimer);retryTimer=null;rateCooldown=false}
 function stage(item){
  if(item.operation)return Promise.resolve(item.operation)
  if(!item.staging)item.staging=Promise.resolve().then(()=>outbox.stage(ownerId,identity,item.revision,item.value)).then(operation=>{
   if(operation?.identity!==identity||operation?.revision!==item.revision||canonicalJSON(operation.value)!==canonicalJSON(item.value))throw failure('DRAFT_OUTBOX_INVALID')
   item.operation=operation;return operation
  }).finally(()=>{item.staging=null})
  return item.staging
 }
 function retryLater(error){
  if(closed||retryTimer!==null)return
  const limited=error?.status===429,retry=retryCount<retryDelays.length
  if(!retry&&!limited)return
  // The journal's rate window is 60 seconds. Keep staging new immutable
  // words during that window, but neither an offer nor an explicit flush
  // may send them early. The final cooldown releases manual retry only;
  // it does not extend the bounded automatic retry budget.
  const delay=limited?60000:retryDelays[retryCount]
  if(retry)retryCount++
  rateCooldown=limited
  retryTimer=schedule(()=>{
   retryTimer=null;rateCooldown=false
   if(closed)return
   if(retry)void flush(false)
   // An offer during the final cooldown published pending, but there is
   // no automatic sender left. Re-enable the owner's retry action.
   else if(pending.length)status('error')
  },delay)
  retryTimer?.unref?.()
 }
 function offer(value){
  if(closed)return false
  const copy=immutable(value),scope=coachDraftOutboxIdentity(copy),key=stableKey(copy)
  if(identity!==null&&scope!==identity)throw failure('DRAFT_OUTBOX_SCOPE_CHANGED')
  identity=scope
  if(key===lastKey)return true
  const revision=(pending.at(-1)?.revision??ack)+1
  if(revision>9999||pending.length>=512){status('error');return false}
  lastKey=key
  const item={revision,value:copy,operation:null,staging:null};pending.push(item)
  // Local staging is independent of a stalled or failed network request.
  // Repair an earlier transient storage failure even during a network
  // cooldown. Keep its original revision and never replace a staged value.
  const missing=pending.find(entry=>entry!==item&&!entry.operation&&!entry.staging)
  if(missing)void stage(missing).catch(()=>{if(!closed)status('error')})
  void stage(item).catch(()=>{if(!closed)status('error')})
  status('pending');void flush();return true
 }
 async function drain(){
  while(!closed&&pending.length){
   const item=pending[0];status('pending')
   try{
    // A browser storage failure must not block a possible server save. Until
    // the server confirms, the exact immutable item remains in this queue.
    await stage(item).catch(error=>{
     if(['COACH_OUTBOX_CONFLICT','COACH_OUTBOX_INVALID','COACH_OUTBOX_SCOPE','DRAFT_OUTBOX_INVALID'].includes(error?.code))throw error
     return null
    })
    if(closed)return null
    const result=await boundedSend(send,item.revision,item.value,{signal:lifetime.signal,timeoutMs})
    if(!acknowledged(result,item.revision,item.value))throw failure('DRAFT_NOT_ACKNOWLEDGED')
    ack=item.revision;pending.shift();retryCount=0
    if(item.operation)await outbox.remove(ownerId,item.operation).catch(()=>{})
   }catch(error){
    if(!closed){
     status('error')
     if(deleted(error)){await discard().catch(()=>{});closedReason=error.code}
     else if(revoked(error)){closed=true;closedReason=error.code||error.message||'ACCOUNT_REVOKED';cancelRetry();lifetime.abort()}
     else if(retryable(error))retryLater(error)
    }
    return null
   }
  }
  if(!closed&&ack)status('saved')
  return closed?null:ack
 }
 function flush(resetRetry=true){
  if(closed||rateCooldown)return Promise.resolve(null)
  if(resetRetry&&!running){cancelRetry();retryCount=0}
  if(!running)running=Promise.resolve().then(async()=>{
   try{let result;do{result=await drain()}while(result!==null&&!closed&&pending.length);return result}
   finally{running=null}
  })
  return running
 }
 async function discard(){
  closed=true;closedReason='discarded';cancelRetry();lifetime.abort()
  await Promise.allSettled(pending.map(item=>item.staging).filter(Boolean))
  if(identity)for(const op of await outbox.list(ownerId))if(op.identity===identity)await outbox.remove(ownerId,op)
  pending.length=0
 }
 return {offer,flush,revision:()=>ack,isStopped:()=>closed,stopReason:()=>closedReason,stop(){closed=true;closedReason??='stopped';cancelRetry();lifetime.abort()},discard,
  settleLocal:()=>Promise.allSettled(pending.map(stage)),pending:()=>pending.length}
}

export function createCoachDraftQueue(send,notify=()=>{},initialRevision=0,options={}){
 if(!Number.isInteger(initialRevision)||initialRevision<0||initialRevision>9999)throw Error('DRAFT_REVISION_INVALID')
 if(options.ownerId)return createDurableCoachDraftQueue(send,notify,initialRevision,options)
 let ack=initialRevision,queued=null,flight=null,running=null,closed=false,lastKey='';
 function status(value){notify(value,ack)}
 function offer(value){
  if(closed)return;
  const {completedAt,...stable}=value.protocol;
  const key=JSON.stringify([value.courseSessionId,value.privateProfileV3Requested===true,stable]);
  if(key===lastKey)return;
  lastKey=key;queued=value;status('pending');void flush();
 }
 async function drain(){
  while(!closed&&(flight||queued)){
   if(!flight){flight={revision:ack+1,value:queued};queued=null}
   status('pending')
   try{
    const result=await send(flight.revision,flight.value);
    if(result?.saved!==true||result.revision!==flight.revision||result.id!==flight.value.protocol.id)throw Error('DRAFT_NOT_ACKNOWLEDGED');
    ack=flight.revision;flight=null;
   }catch{if(!closed)status('error');return null}
  }
  if(!closed&&ack)status('saved');
  return closed?null:ack;
 }
 function flush(){
  if(closed)return Promise.resolve(null);
  if(!running){
   // Publish the running promise before drain can synchronously notify callers.
   // A new offer during the saved notification must not be stranded behind
   // the promise that is about to settle. Do not auto-loop on failed writes.
   running=Promise.resolve().then(async()=>{
    try{
     let result;
     do{result=await drain()}while(result!==null&&!closed&&(flight||queued));
     return result;
    }finally{running=null}
   });
  }
  return running;
 }
 function stop(){closed=true;queued=null}
 return {offer,flush,stop,revision:()=>ack,isStopped:()=>closed,stopReason:()=>closed?'stopped':null};
}
