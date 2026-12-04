// Practice attempt event contract. The existing authenticated owner-scoped journal is the only intended persistence boundary.
// Never invoke this pure reducer on unverified browser/provider history or interpret it as a consent, access, clinical or course-credit authority.
const VERSION="hh-practice-attempt-v1",MAX_EVENTS=128
const ID=/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,159}$/
const LANG=["en","ru","es"]
const MODES=["live-neutral","self-guided","private-authorized"]
const ADAPT=["shorter","longer-pause","simpler","external-focus","eyes-open","neutral-object"]
const END=["completed","stopped","declined","skipped"]
const SCOPE_KEYS=["ownerId","courseId","sessionId","coachId","sessionAttemptId","locale","mode"]
const HEADER_KEYS=["schema","scope","attemptId","decisionId","practiceId","resourceId","resourceVersion","targetId","maxDurationSeconds"]
function fail(code){throw new Error("PRACTICE_ATTEMPT_"+code)}
function plain(x){return x!==null&&typeof x==="object"&&!Array.isArray(x)&&[Object.prototype,null].includes(Object.getPrototypeOf(x))}
function keys(x,required,optional=[]){return plain(x)&&required.every(k=>Object.hasOwn(x,k))&&Object.keys(x).every(k=>required.includes(k)||optional.includes(k))}
function validId(x){return typeof x==="string"&&ID.test(x)}
function validScope(s){return keys(s,SCOPE_KEYS)&&SCOPE_KEYS.filter(k=>k!=="locale"&&k!=="mode").every(k=>validId(s[k]))&&LANG.includes(s.locale)&&MODES.includes(s.mode)}
function copyScope(s){return Object.fromEntries(SCOPE_KEYS.map(k=>[k,s[k]]))}
function sameScope(a,b){return validScope(a)&&validScope(b)&&SCOPE_KEYS.every(k=>a[k]===b[k])}
function freeze(x){if(x&&typeof x==="object"&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x)}return x}
function validHeader(h){
 return keys(h,HEADER_KEYS)&&h.schema===VERSION&&validScope(h.scope)&&["attemptId","decisionId","practiceId","resourceId","resourceVersion"].every(k=>validId(h[k]))&&(h.targetId===null||validId(h.targetId))&&Number.isSafeInteger(h.maxDurationSeconds)&&h.maxDurationSeconds>=1&&h.maxDurationSeconds<=3600
}
function canonicalEvent(event){
 if(!plain(event)||!validId(event.id)||typeof event.type!=="string")fail("EVENT")
 const {id,type}=event
 switch(type){
 case "recommended":case "accepted":case "started":case "resumed":case "declined":case "skipped":
  if(!keys(event,["id","type"]))fail("EVENT");return {id,type}
 case "adapted":
  if(!keys(event,["id","type","adaptation"])||!ADAPT.includes(event.adaptation))fail("EVENT")
  return {id,type,adaptation:event.adaptation}
 case "completed":case "interrupted":case "stopped":
  if(!keys(event,["id","type","elapsedSeconds"])||!Number.isSafeInteger(event.elapsedSeconds)||event.elapsedSeconds<0||event.elapsedSeconds>3600)fail("EVENT")
  return {id,type,elapsedSeconds:event.elapsedSeconds}
 case "before":case "after":
  if(!keys(event,["id","type","targetId","rating"])||!validId(event.targetId)||!Number.isInteger(event.rating)||event.rating<0||event.rating>10)fail("EVENT")
  return {id,type,targetId:event.targetId,rating:event.rating}
 case "feedback":
  if(!keys(event,["id","type","comfort","useful","repeat"])||!["comfortable","neutral","uncomfortable"].includes(event.comfort)||![true,false,null].includes(event.useful)||![true,false,null].includes(event.repeat))fail("EVENT")
  return {id,type,comfort:event.comfort,useful:event.useful,repeat:event.repeat}
 default:fail("EVENT")
 }
}
function replay(header,events){
 if(!validHeader(header)||!Array.isArray(events)||events.length<1||events.length>MAX_EVENTS)fail("RECORD")
 let status=null,elapsed=0,startedCount=0,before=null,after=null,feedback=null
 const ids=new Set(),adaptations=[]
 for(const input of events){
  const e=canonicalEvent(input)
  if(ids.has(e.id))fail("DUPLICATE_EVENT");ids.add(e.id)
  switch(e.type){
  case "recommended":
   if(status!==null)fail("TRANSITION");status="recommended";break
  case "accepted":
   if(status!=="recommended"||elapsed>=header.maxDurationSeconds)fail("TRANSITION");status="accepted";break
  case "started":
   if(status!=="accepted"||elapsed>=header.maxDurationSeconds)fail("TRANSITION");status="started";startedCount++;break
  case "adapted":
   if(status!=="started")fail("TRANSITION");adaptations.push(e.adaptation);break
  case "interrupted":
   if(status!=="started"&&status!=="accepted"&&status!=="recommended")fail("TRANSITION")
   if(status!=="started"&&e.elapsedSeconds!==0)fail("DURATION")
   if(elapsed+e.elapsedSeconds>header.maxDurationSeconds)fail("DURATION")
   elapsed+=e.elapsedSeconds;status="interrupted";break
  case "resumed":
   if(status!=="interrupted"||elapsed>=header.maxDurationSeconds)fail("TRANSITION");status="recommended";break
  case "completed":
   if(status!=="started"||elapsed+e.elapsedSeconds<=0||elapsed+e.elapsedSeconds>header.maxDurationSeconds)fail("TRANSITION")
   elapsed+=e.elapsedSeconds;status="completed";break
  case "stopped":
   if(!["started","accepted","recommended","interrupted"].includes(status))fail("TRANSITION")
   if(status!=="started"&&e.elapsedSeconds!==0)fail("DURATION")
   if(elapsed+e.elapsedSeconds>header.maxDurationSeconds)fail("DURATION")
   elapsed+=e.elapsedSeconds;status="stopped";break
  case "declined":case "skipped":
   if(!["recommended","accepted"].includes(status)||startedCount!==0)fail("TRANSITION");status=e.type;break
  case "before":
   if(!["recommended","accepted"].includes(status)||startedCount!==0||before!==null||header.targetId===null||e.targetId!==header.targetId)fail("RATING")
   before=e.rating;break
  case "after":
   if(!["completed","stopped"].includes(status)||startedCount===0||after!==null||header.targetId===null||e.targetId!==header.targetId)fail("RATING")
   after=e.rating;break
  case "feedback":
   if(!["completed","stopped"].includes(status)||startedCount===0||feedback!==null)fail("FEEDBACK")
   feedback={comfort:e.comfort,useful:e.useful,repeat:e.repeat};break
  default:fail("EVENT")
  }
 }
 if(!status)fail("RECORD")
 return {status,elapsedSeconds:elapsed,startedCount,before,after,feedback,adaptations,terminal:END.includes(status),requiresFreshPermission:status==="recommended"||status==="interrupted",delta:before!==null&&after!==null?after-before:null}
}
export function createPracticeAttempt(context,selection){
 // context is constructed only from the authorized existing server/session boundary.
 if(!keys(context,["scope","eligibleResource","accessVerified","safetyVerified"])||!validScope(context.scope)||context.accessVerified!==true||context.safetyVerified!==true)fail("SCOPE")
 const r=context.eligibleResource
 if(!plain(r)||!validId(r.practiceId)||!validId(r.resourceId)||!validId(r.version)||!Array.isArray(r.courseIds)||!Array.isArray(r.coachIds)||!Array.isArray(r.languages)||!r.courseIds.includes(context.scope.courseId)||!r.coachIds.includes(context.scope.coachId)||!r.languages.includes(context.scope.locale))fail("RESOURCE")
 if(r.sessionIds!==undefined&&(!Array.isArray(r.sessionIds)||!r.sessionIds.includes(context.scope.sessionId)))fail("RESOURCE")
 if(!keys(selection,["attemptId","decisionId","eventId","practiceId","resourceId","resourceVersion","maxDurationSeconds"],["targetId"])||selection.practiceId!==r.practiceId||selection.resourceId!==r.resourceId||selection.resourceVersion!==r.version)fail("RESOURCE")
 const max=r.maxDurationSeconds??r.durationSeconds
 if(!Number.isSafeInteger(max)||max<1||max>3600||selection.maxDurationSeconds>max)fail("DURATION")
 const header={schema:VERSION,scope:copyScope(context.scope),attemptId:selection.attemptId,decisionId:selection.decisionId,practiceId:selection.practiceId,resourceId:selection.resourceId,resourceVersion:selection.resourceVersion,targetId:selection.targetId??null,maxDurationSeconds:selection.maxDurationSeconds}
 const events=[canonicalEvent({id:selection.eventId,type:"recommended"})]
 replay(header,events)
 return freeze({header,revision:1,events})
}
// Validate the full, bounded persisted event history before any projection or append.
// Scope is supplied by the verified owner/session boundary, never recovered from untrusted JSON.
function verifiedRecord(record,scope){
 if(!keys(record,["header","revision","events"])||!validHeader(record.header)||!sameScope(record.header.scope,scope)||!Array.isArray(record.events)||
    !Number.isSafeInteger(record.revision)||record.revision<1||record.revision>MAX_EVENTS||record.events.length!==record.revision)fail("SCOPE")
 // Array.from deliberately validates sparse elements too.
 const events=Array.from(record.events,canonicalEvent)
 const header=Object.fromEntries(HEADER_KEYS.map(k=>[k,k==="scope"?copyScope(record.header.scope):record.header[k]]))
 const summary=replay(header,events)
 return {header,events,summary}
}
export function restorePracticeAttempt(record,scope){
 const {header,events}=verifiedRecord(record,scope)
 return freeze({header,revision:record.revision,events})
}
export function appendPracticeEvent(record,event,{scope,expectedRevision}={}){
 const canonical=restorePracticeAttempt(record,scope),e=canonicalEvent(event)
 const previous=canonical.events.find(x=>x.id===e.id)
 // Retries with the same immutable event ID are idempotent even after a successful
 // CAS changed revision. Reusing an ID with changed content is a conflict.
 if(previous){if(JSON.stringify(previous)!==JSON.stringify(e))fail("EVENT_CONFLICT");return canonical}
 if(!Number.isSafeInteger(expectedRevision)||expectedRevision!==canonical.revision)fail("REVISION_CONFLICT")
 const events=[...canonical.events,e]
 replay(canonical.header,events)
 return freeze({header:canonical.header,revision:canonical.revision+1,events})
}
export function practiceAttemptOutcome(record,scope){
 const {summary}=verifiedRecord(record,scope)
 return freeze({attemptId:record.header.attemptId,practiceId:record.header.practiceId,resourceId:record.header.resourceId,resourceVersion:record.header.resourceVersion,status:summary.status,revision:record.revision,attempted:summary.startedCount>0,actualDurationSeconds:summary.elapsedSeconds,adaptations:summary.adaptations,before:summary.before,after:summary.after,delta:summary.delta,feedback:summary.feedback,terminal:summary.terminal,requiresFreshPermission:summary.requiresFreshPermission,subjective:true,awardsCourseCredit:false})
}
export function practicePreferenceEvidence(records,{ownerId,complete=false}={}){
 if(!validId(ownerId)||!Array.isArray(records)||records.length>1000)fail("SCOPE")
 const latest=new Map()
 for(const record of records){
  if(!validScope(record?.header?.scope)||record.header.scope.ownerId!==ownerId)fail("SCOPE")
  const value=restorePracticeAttempt(record,record.header.scope)
  const id=value.header.attemptId,prior=latest.get(id)
  if(prior){
   if(JSON.stringify(prior.header)!==JSON.stringify(value.header))fail("ATTEMPT_CONFLICT")
   const shorter=prior.revision<=value.revision?prior:value,longer=prior.revision<=value.revision?value:prior
   if(!shorter.events.every((e,i)=>JSON.stringify(e)===JSON.stringify(longer.events[i])))fail("ATTEMPT_CONFLICT")
   latest.set(id,longer)
  }else latest.set(id,value)
 }
 const groups=new Map()
 for(const r of latest.values()){
  const o=practiceAttemptOutcome(r,r.header.scope)
  // Different versions are never merged into one claim of effectiveness.
  const key=JSON.stringify([o.practiceId,o.resourceId,o.resourceVersion])
  const row=groups.get(key)||{practiceId:o.practiceId,resourceId:o.resourceId,resourceVersion:o.resourceVersion,attempts:0,completed:0,comfortable:0,uncomfortable:0,declined:0,repeatWanted:0,comfortableRepeatWanted:0,paired:0}
  if(o.attempted)row.attempts++
  if(o.status==="completed")row.completed++
  if(o.status==="declined"||o.status==="skipped")row.declined++
  if(o.feedback?.comfort==="comfortable")row.comfortable++
  if(o.feedback?.comfort==="uncomfortable")row.uncomfortable++
  if(o.feedback?.repeat===true&&o.feedback.comfort!=="uncomfortable")row.repeatWanted++
  if(o.status==="completed"&&o.feedback?.comfort==="comfortable"&&o.feedback.repeat===true&&o.feedback.useful!==false)row.comfortableRepeatWanted++
  if(o.delta!==null)row.paired++
  groups.set(key,row)
 }
 return freeze({complete:complete===true,items:[...groups.values()].map(row=>({...row,excludeAutomaticRepeat:row.uncomfortable>0||row.declined>0,preferRepeat:complete===true&&row.uncomfortable===0&&row.declined===0&&row.comfortableRepeatWanted>0})),subjective:true})
}
export const PRACTICE_ATTEMPT_SCHEMA=VERSION
