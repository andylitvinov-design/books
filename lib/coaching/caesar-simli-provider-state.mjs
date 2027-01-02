import {createHash} from 'node:crypto'
import {fetchSimliHistory,verifiedSimliRoleContract,reviewedCaesarBrokerPolicy} from './lukas-simli-lifecycle.mjs'
import {readSimliChannel} from './lukas-simli-readiness.mjs'

const isWhole=value=>Number.isSafeInteger(value)&&value>=0
const isSeconds=value=>Number.isFinite(value)&&value>=0
const maxHistoryWindow=32*86400
const sessionIdPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function cycleCharges(rows,start,end){
  if(!Array.isArray(rows)||rows.length>=10000)return null
  const seen=new Set()
  let used=0
  for(const row of rows){
    if(typeof row?.id!=='string'||!sessionIdPattern.test(row.id)||
      !isSeconds(row.startTime)||row.startTime<start||
      !isSeconds(row.endTime)||row.endTime<=row.startTime||row.endTime>end||
      typeof row.endReason!=='string'||!row.endReason.trim()||
      !isSeconds(row.sessionTotalTime)||!isSeconds(row.estimatedCost?.simliBilledSeconds))return null
    const id=row.id.toLowerCase()
    if(seen.has(id))return null
    seen.add(id)
    used+=Math.ceil(Math.max(row.sessionTotalTime,row.estimatedCost.simliBilledSeconds))
    if(!isWhole(used))return null
  }
  return used
}

/** Server-owned approval tied to the configured credential. The backend role
 * can read approval but cannot grant it. No request data can alter the budget. */
export function createCaesarSimliProviderState({config,transaction,apiKey,brokerReview=null,now=()=>Math.floor(Date.now()/1000),readChannel=readSimliChannel,readHistory=fetchSimliHistory}){
  return async function readProviderState(access,action){
    if(access?.googleVerified!==true||!access.actor?.id||typeof apiKey!=='string'||!apiKey.trim())return null
    const fingerprint=createHash('sha256').update(apiKey).digest('hex')
    const approval=await transaction(config,access.actor,async db=>(await db.query(`select
      provider_cycle, cycle_start_seconds::float8, cycle_end_seconds::float8, free_seconds, overhead_seconds, contract,
      floor(extract(epoch from ((date_trunc('month',clock_timestamp() at time zone 'America/Toronto')
        + interval '1 month') at time zone 'America/Toronto')))::float8 as month_end_seconds
      from app_private.simli_video_free_approval where key_fingerprint=$1`,[fingerprint])).rows[0])
    const time=now()
    if(!approval)return null
    // Independent evidence belongs in the existing operator-only approval
    // row. A deployment can pin that exact review, never grant it by itself.
    const contract=brokerReview&&brokerReview===approval.contract?.caesarBrokerReviewSha?
      reviewedCaesarBrokerPolicy(approval.contract):approval.contract
    if(!verifiedSimliRoleContract(contract,time,'coach'))return null
    if(action==='end')return {apiKey,contract}

    const {provider_cycle:providerCycle,cycle_start_seconds:cycleStart,cycle_end_seconds:cycleEndSeconds,
      month_end_seconds:monthEndSeconds,free_seconds:freeSeconds,overhead_seconds:overheadSeconds}=approval
    if(!['start','status'].includes(action)||typeof providerCycle!=='string'||!providerCycle.trim()||providerCycle.length>100||
      !isWhole(cycleStart)||!isWhole(cycleEndSeconds)||cycleStart>=time||cycleEndSeconds<=time||
      cycleEndSeconds-cycleStart>maxHistoryWindow||!isWhole(monthEndSeconds)||monthEndSeconds<=time||
      !isWhole(freeSeconds)||freeSeconds<1||freeSeconds>3000||
      !isWhole(overheadSeconds)||overheadSeconds>=freeSeconds)return null

    // A status click checks only first-party editorial approval. A start rechecks actual channel and remaining time.
    if(action==='status')return {approvedForConsent:true}
    const {activeCount}=await readChannel({apiKey})
    if(!isWhole(activeCount))return null
    if(activeCount>0)return {channelActiveCount:activeCount}
    const used=cycleCharges(await readHistory({apiKey,fromSeconds:cycleStart,toSeconds:time}),cycleStart,time)
    if(used===null)return null
    return {apiKey,contract,providerCycle,cycleEndSeconds,monthEndSeconds,overheadSeconds,
      observedAtSeconds:time,providerRemaining:Math.max(0,freeSeconds-used),
      freeOnly:true,providerCycleVerified:true,channelActiveCount:0}
  }
}
