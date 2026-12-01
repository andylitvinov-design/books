// Per-tab, in-memory transport only. The server owns dates, policy and elapsed
// time. There is no timer arithmetic, storage token or provider request here.
export function validCoachDraftLogicalTime(value){
 if(!value||typeof value.historyKnown!=='boolean'||!Number.isSafeInteger(value.revision)||value.revision<0||
   !Number.isInteger(value.budgetSeconds)||value.budgetSeconds<=0||value.budgetSeconds>7200||
   !Number.isInteger(value.observedSeconds)||value.observedSeconds<0||value.observedSeconds>value.budgetSeconds||
   !['unknown','not_started','active','paused','time_limit'].includes(value.status))return false
 if(value.policy!==undefined&&(!value.policy||value.policy.budgetSeconds!==value.budgetSeconds||
   typeof value.policy.courseSessionId!=='string'||value.policy.courseSessionId.length>100||
   ![null,'string'].includes(value.policy.scenarioVersion===null?null:typeof value.policy.scenarioVersion)||
   ![null,'string'].includes(value.policy.templateVersion===null?null:typeof value.policy.templateVersion)))return false
 if(value.lastActivityAt!==undefined&&value.lastActivityAt!==null&&
   (typeof value.lastActivityAt!=='string'||!Number.isFinite(Date.parse(value.lastActivityAt))||new Date(value.lastActivityAt).toISOString()!==value.lastActivityAt))return false
 return value.historyKnown?value.elapsedSeconds===value.observedSeconds&&value.remainingSeconds===value.budgetSeconds-value.elapsedSeconds:
  value.elapsedSeconds===null&&value.remainingSeconds===null
}
export function createCoachDraftClockClient({id,send,notify=()=>{},failed=()=>{},makeId=()=>crypto.randomUUID()}){
 let snapshot=null,leaseId=null,pending=null,chain=Promise.resolve(),closed=false,decisionEpoch=0
 function adopt(value){
  if(!validCoachDraftLogicalTime(value))throw Error('DRAFT_CLOCK_RECEIPT_INVALID')
  if(!snapshot||value.revision>=snapshot.revision)snapshot=value
 }
 async function flush(){
  if(!pending||closed)return snapshot
  const request=pending,result=await send(request)
  if(closed)return null
  if(!validCoachDraftLogicalTime(result?.logicalTime)||result.logicalTime.revision<request.expectedClockRevision||
     (result.leaseId!==undefined&&typeof result.leaseId!=='string'))throw Error('DRAFT_CLOCK_RECEIPT_INVALID')
  adopt(result.logicalTime);leaseId=result.leaseId??null;pending=null
  notify(snapshot)
  if(result.requiresContinue||snapshot.status==='paused'&&request.operation!=='pause'){decisionEpoch++;failed(Error('COACH_RECOVERY_REQUIRED'))}
  return snapshot
 }
 async function stopPendingObservation(){
  const observation=pending
  pending={action:'clock',id,operation:'pause',operationId:makeId(),expectedClockRevision:snapshot.revision,leaseId}
  try{return await flush()}
  catch(error){
   // If the observation was committed but its response was lost, its original
   // CAS is now stale. Replay only after a conflicting stop proves that a new
   // observation cannot be credited by this retry.
   if(error?.status!==409)throw error
   pending=observation;await flush()
   if(!leaseId)return snapshot
   pending={action:'clock',id,operation:'pause',operationId:makeId(),expectedClockRevision:snapshot.revision,leaseId}
   return flush()
  }
 }
 function enqueue(operation){
  const requestedEpoch=decisionEpoch
  const next=chain.catch(()=>{}).then(async()=>{
   if(closed||requestedEpoch!==decisionEpoch)return null
   if(operation==='pause'&&pending?.operation==='observe'&&leaseId)return stopPendingObservation()
   await flush()
   if(!snapshot||requestedEpoch!==decisionEpoch)return null
   if(operation==='start'&&(leaseId||snapshot.status==='time_limit'))return snapshot
   if(operation!=='start'&&!leaseId)return snapshot
   pending={action:'clock',id,operation,operationId:makeId(),expectedClockRevision:snapshot.revision,
    ...(operation==='start'?{confirmed:true}:{leaseId})}
   return flush()
  }).catch(error=>{if(!closed){decisionEpoch++;failed(error)}return null})
  chain=next;return next
 }
 return {adopt,start:()=>enqueue('start'),observe:()=>enqueue('observe'),pause:()=>enqueue('pause'),
  close(){closed=true;leaseId=null;pending=null},snapshot:()=>snapshot}
}
