export const COACHING_ALLOWANCE_CLOSURE_CUE='The daily free time is nearly used. At the next natural reply, briefly reflect what the person actually said and close warmly. Open no new topic or practice. Do not claim completion or say that the person asked to stop'
const levels=['low','critical','empty']

export function createCoachingAllowanceNotices(deadlineAt,{clock=Date.now,emit}){
 let previous=-1
 return (now=clock())=>{
  if(!Number.isSafeInteger(deadlineAt)||!Number.isSafeInteger(now))return
  const left=deadlineAt-now
  const index=left<=0?2:left<=60000?1:left<=300000?0:-1
  if(index<=previous)return
  previous=index
  emit({type:'hh_coaching_allowance',level:levels[index]})
 }
}

export function readCoachingAllowanceNotice(packet,phase){
 if(packet?.type!=='hh_coaching_allowance'||Object.keys(packet).length!==2||
   !levels.includes(packet.level)||!['active','pausing','ending'].includes(phase))return null
 return {kind:'allowance',level:packet.level}
}

// Browser notices are advisory. The transport keeps its existing expiry and
// emits the terminal outcome itself, after closing media.
export function scheduleCoachingAllowanceNotices(deadlineAt,{clock=Date.now,emit,schedule=setTimeout,cancel=clearTimeout}){
 const report=createCoachingAllowanceNotices(deadlineAt,{clock,emit})
 let timer,stopped=false
 function tick(){
  if(stopped||!Number.isSafeInteger(deadlineAt))return
  const now=clock(),left=deadlineAt-now
  if(left<=0)return
  report(now)
  const threshold=[300000,60000].find(boundary=>left>boundary)
  if(!stopped&&threshold!==undefined)timer=schedule(tick,left-threshold)
 }
 tick()
 return ()=>{stopped=true;if(timer!==undefined)cancel(timer)}
}
