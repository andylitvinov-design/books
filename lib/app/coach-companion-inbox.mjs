// Pure in-app delivery policy. No external provider, push, or dialogue storage.
const day=86400000,week=7*day,maxSeen=500,maxMessages=40
const locales=["ru","en","es"]
const plain=o=>!!o&&typeof o==="object"&&!Array.isArray(o)
const hex=s=>typeof s==="string"&&/^[a-f0-9]{64}$/.test(s)
const uuid=s=>typeof s==="string"&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(s)
const ts=n=>Number.isSafeInteger(n)&&n>=0

export function normalizeInboxCommand(raw,allowed){
 if(!plain(raw)||typeof raw.action!=="string")return null
 if(["sync","disable"].includes(raw.action))return Object.keys(raw).length===1?{action:raw.action}:null
 if(raw.action==="dismiss")return Object.keys(raw).length===2&&hex(raw.id)?{action:raw.action,id:raw.id}:null
 if(raw.action==="enable"&&Object.keys(raw).length===4&&raw.consent===true&&locales.includes(raw.locale)&&(raw.coachId===null||allowed.includes(raw.coachId)))return {action:raw.action,locale:raw.locale,coachId:raw.coachId}
 return null
}

export function createInboxState(command,generation,now){
 if(!uuid(generation)||!ts(now))throw Error("COMPANION_STATE_INVALID")
 return {version:1,generation,enabledAt:now,locale:command.locale,coachId:command.coachId,baseline:false,seen:[],messages:[],deliveries:[]}
}

export function validInboxState(s){
 return plain(s)&&s.version===1&&uuid(s.generation)&&ts(s.enabledAt)&&locales.includes(s.locale)&&(s.coachId===null||typeof s.coachId==="string"&&/^[a-z][a-z0-9-]{1,40}$/.test(s.coachId))&&typeof s.baseline==="boolean"&&
  Array.isArray(s.seen)&&s.seen.length<=maxSeen&&s.seen.every(hex)&&new Set(s.seen).size===s.seen.length&&
  Array.isArray(s.deliveries)&&s.deliveries.length<=3&&s.deliveries.every(n=>ts(n)&&n>=s.enabledAt)&&
  Array.isArray(s.messages)&&s.messages.length<=maxMessages&&new Set(s.messages.map(m=>m?.id)).size===s.messages.length&&s.messages.every(m=>plain(m)&&hex(m.id)&&s.seen.includes(m.id)&&["test","course"].includes(m.kind)&&locales.includes(m.locale)&&typeof m.coachId==="string"&&/^[a-z][a-z0-9-]{1,40}$/.test(m.coachId)&&ts(m.at)&&m.at>=s.enabledAt&&typeof m.text==="string"&&m.text.length>0&&m.text.length<=600)
}

export function eligibleCourseEvent(c){
 if(!plain(c)||!["growth","clarity","therapy"].includes(c.kind)||typeof c.id!=="string"||!/^[a-zA-Z0-9_-]{1,90}$/.test(c.id)||c.key!==c.kind+":"+c.id||c.state!=="completed"||c.percent!==100||!Number.isSafeInteger(c.total)||c.total<1||c.done!==c.total)return false
 return c.kind==="clarity"?c.total===3600000:c.kind==="therapy"?c.total===2700000:true
}

export function applyInboxSnapshot(state,snapshot,now,allowed){
 if(!validInboxState(state)||!ts(now)||now<state.enabledAt)throw Error("COMPANION_STATE_INVALID")
 const next={...state,seen:[...state.seen],messages:[...state.messages],deliveries:state.deliveries.filter(t=>t>now-week)}
 const seen=new Set(next.seen),courses=Array.isArray(snapshot?.courses)?snapshot.courses.filter(c=>plain(c)&&hex(c.id)&&c.kind==="course"):[],chosen=state.coachId!==null?state.coachId:snapshot?.coachId
 // A complete, bounded initial snapshot is required. Never congratulate historical courses.
 if(!next.baseline&&snapshot?.courseCoverageComplete===true){
  const unique=[...new Set(courses.map(c=>c.id))].filter(id=>!seen.has(id))
  if(seen.size+unique.length<=maxSeen){
   for(const id of unique){seen.add(id);next.seen.push(id)}
   next.baseline=true
  }
 }
 if(!allowed.includes(chosen)||seen.size>=maxSeen||next.deliveries.some(t=>t>now-day)||next.deliveries.length>=3)return next
 const validEvent=c=>plain(c)&&hex(c.id)&&!seen.has(c.id)&&typeof c.text==="string"&&c.text.length>0&&c.text.length<=600
 const eligibleCourses=state.baseline&&snapshot?.courseCoverageComplete===true?courses.filter(validEvent):[]
 const candidate=snapshot?.test
 const test=validEvent(candidate)&&candidate.kind==="test"&&ts(candidate.at)&&candidate.at>=state.enabledAt&&candidate.at<=now&&candidate.at>now-week?candidate:null
 // Course completion gets priority; a test may still be shown on a later refresh.
 const event=eligibleCourses[0]||test
 if(!event)return next
 next.seen.push(event.id)
 next.deliveries.push(now)
 next.messages=[...next.messages,{id:event.id,kind:event.kind,locale:state.locale,coachId:chosen,at:now,text:event.text}].slice(-maxMessages)
 return next
}

export function dismissInboxMessage(state,id){
 if(!validInboxState(state)||!hex(id))throw Error("COMPANION_STATE_INVALID")
 return {...state,messages:state.messages.filter(m=>m.id!==id)}
}

export function inboxProjection(state,enabled){
 if(state!==null&&!validInboxState(state))throw Error("COMPANION_STATE_INVALID")
 return {available:enabled===true,consent:!!state,coachId:state?.coachId??null,locale:state?.locale??null,items:state?state.messages.map(m=>({...m})).reverse():[]}
}
