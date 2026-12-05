// Server-only logical transport lease. No browser timer can reset this budget.
// A missing closure consumes the reserved interval; a setup lease cannot start
// after expiry. All mutations must be serialized in the owner journal transaction.
export const ANALYSIS_VOICE_BUDGET_MS=360000
const SETUP_MS=20000,GRACE_MS=15000
const idOk=id=>typeof id==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/iu.test(id)
const tick=n=>Number.isSafeInteger(n)&&n>=0
const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k))
const fail=()=>{throw Error('ANALYSIS_VOICE_CLOCK_INVALID')}
export function normalizeAnalysisVoiceClock(value){
 if(value===undefined||value===null)return {version:1,usedMs:0,lease:null}
 if(!exact(value,['version','usedMs','lease'])||value.version!==1||!tick(value.usedMs)||value.usedMs>ANALYSIS_VOICE_BUDGET_MS)fail()
 const lease=value.lease
 if(lease!==null){
  if(!exact(lease,['id','phase','expiresAt','startedAt','deadlineAt'])||!idOk(lease.id)||!tick(lease.expiresAt)||!['setup','active'].includes(lease.phase))fail()
  if(lease.phase==='setup'&&(lease.startedAt!==null||lease.deadlineAt!==null))fail()
  if(lease.phase==='active'&&(!tick(lease.startedAt)||!tick(lease.deadlineAt)||lease.deadlineAt<=lease.startedAt||
    lease.deadlineAt-lease.startedAt>ANALYSIS_VOICE_BUDGET_MS-value.usedMs||lease.expiresAt!==lease.deadlineAt+GRACE_MS))fail()
 }
 return {version:1,usedMs:value.usedMs,lease:lease?{...lease}:null}
}
function expire(value,now){
 const clock=normalizeAnalysisVoiceClock(value)
 if(!tick(now))fail()
 if(clock.lease&&now>=clock.lease.expiresAt){
  const lease=clock.lease
  if(lease.phase==='active')clock.usedMs+=lease.deadlineAt-lease.startedAt
  clock.lease=null
 }
 return clock
}
export function claimAnalysisVoiceClock(value,leaseId,now){
 if(!idOk(leaseId))fail()
 const clock=expire(value,now)
 if(clock.lease)throw Error('ANALYSIS_VOICE_BUSY')
 if(clock.usedMs>=ANALYSIS_VOICE_BUDGET_MS)throw Error('ANALYSIS_VOICE_TIME_LIMIT')
 clock.lease={id:leaseId,phase:'setup',expiresAt:now+SETUP_MS,startedAt:null,deadlineAt:null}
 return normalizeAnalysisVoiceClock(clock)
}
export function activateAnalysisVoiceClock(value,leaseId,now,hardDeadline){
 const clock=expire(value,now),lease=clock.lease
 if(!idOk(leaseId)||!lease||lease.id!==leaseId||lease.phase!=='setup'||!tick(hardDeadline)||hardDeadline<=now)fail()
 const deadlineAt=Math.min(hardDeadline,now+ANALYSIS_VOICE_BUDGET_MS-clock.usedMs)
 if(deadlineAt<=now)throw Error('ANALYSIS_VOICE_TIME_LIMIT')
 clock.lease={id:leaseId,phase:'active',startedAt:now,deadlineAt,expiresAt:deadlineAt+GRACE_MS}
 return normalizeAnalysisVoiceClock(clock)
}
// Called only after upstream closure was observed, or before an upstream
// was created. An old release must never clear a newer lease.
export function settleAnalysisVoiceClock(value,leaseId,now){
 const clock=normalizeAnalysisVoiceClock(value)
 if(!tick(now)||!idOk(leaseId))fail()
 const lease=clock.lease
 if(!lease||lease.id!==leaseId)return clock
 if(lease.phase==='active'){
  const reserved=lease.deadlineAt-lease.startedAt
  const spent=now<lease.startedAt?reserved:Math.min(reserved,now-lease.startedAt)
  clock.usedMs+=spent
 }
 clock.lease=null
 return normalizeAnalysisVoiceClock(clock)
}
export function analysisVoiceBudgetView(value,now){
 const clock=expire(value,now),lease=clock.lease
 const activeMs=lease?.phase==='active'?Math.min(lease.deadlineAt-lease.startedAt,now<lease.startedAt?lease.deadlineAt-lease.startedAt:now-lease.startedAt):0
 const usedMs=clock.usedMs+activeMs
 return {usedMs,remainingMs:ANALYSIS_VOICE_BUDGET_MS-usedMs,busy:lease!==null}
}
