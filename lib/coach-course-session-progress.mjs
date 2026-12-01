import {clarityCourseDay,clarityCourseId} from './coaching/clarity-course.mjs'
import {INTRODUCTORY_COACH_SESSION_ID} from './coaching/coach-program-topics.mjs'
import {COACH_ACQUAINTANCE_ID} from './coaching/coach-acquaintance.mjs'
import {resolveClarityDialogueRelease} from './coaching/clarity-scenario-releases.mjs'
import {validClarityRunSummary} from './coaching/clarity-resume-scope.mjs'
// Read-only projection of the authenticated server clock. Never infer elapsed time from a coach, practice, URL or browser timer.
export function projectCourseSession(clock,count=3){
 if(!Number.isInteger(count)||count<1||count>8)return null
 if(clock===null)return {session:1,percent:0,complete:false}
 if(!clock||typeof clock.complete!=='boolean'||!Array.isArray(clock.days)||clock.days.length!==count)return null
 let next=null
 for(let i=0;i<count;i++){
  const d=clock.days[i]
  if(!d||d.day!==i+1||!Number.isSafeInteger(d.elapsedMs)||d.elapsedMs<0||d.elapsedMs>1200000||!['not_started','active','paused','time_limit'].includes(d.status)||d.remainingMs!==1200000-d.elapsedMs)return null
  if((d.status==='time_limit')!==(d.elapsedMs===1200000)||(d.status==='not_started'&&d.elapsedMs!==0))return null
  if(next!==null&&d.status!=='not_started')return null
  if(next===null&&d.status!=='time_limit')next=d
 }
 if(clock.complete!==(next===null)||clock.currentDay!==(next?.day??null))return null
 return next?{session:next.day,percent:Math.floor(next.elapsedMs/12000),complete:false}:{session:count,percent:100,complete:true}
}

// A new day is allowed only on an exact owner-verified server start receipt.
// Unknown or partial draft history is never proof of absence.
export function validBoundClarityStart(receipt,courseRunId,topic){
 const uuid=value=>typeof value==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(value)
 return Boolean(uuid(courseRunId)&&receipt?.courseRunId===courseRunId&&[1,2,3].includes(receipt.day)&&topic==='clarity_day_'+receipt.day&&uuid(receipt.protocolId)&&receipt.protocolId!==courseRunId&&
  (receipt.dialogueRelease===undefined||resolveClarityDialogueRelease(topic,receipt.dialogueRelease)))
}
export function resolveSavedCoachSession({accountSaving,ready,busy,error,cursor,items=[],topic,personaId,courseRunId=null,boundStart=null,canResume}){
 if(!accountSaving)return {kind:courseRunId?'lookup':'new'}
 if(busy||!ready||error)return {kind:'lookup'}
 const matches=items.filter(item=>item.courseSessionId===topic&&(!courseRunId||item.courseRunId===courseRunId))
 if(cursor||matches.length>1)return {kind:'choose'}
 if(!matches.length)return courseRunId?(validBoundClarityStart(boundStart,courseRunId,topic)&&items.length===0?{kind:'new',boundStart}:{kind:'choose'}):{kind:'new'}
 const item=matches[0]
 return {kind:(canResume?canResume(item):item.personaId===personaId)?'resume':'choose',item}
}


// Generic cards use the newest enrollment. An explicit run never falls back.
export function projectClarityCard(data,requestedRunId=null,count=3){
 if(!data||typeof data!=='object')return null
 let run
 if(requestedRunId){
  run=data.run
  if(!validClarityRunSummary(run,requestedRunId))return null
 }else{
  if(!Array.isArray(data.runs)||typeof data.hasMore!=='boolean')return null
  if(!data.runs.length)return data.hasMore?null:{runId:null,protocolId:null,progress:projectCourseSession(null,count)}
  run=data.runs[0]
  if(!validClarityRunSummary(run,run?.id))return null
 }
 const progress=projectCourseSession({complete:run.status==='completed',currentDay:run.currentDay,days:run.days},count)
 return progress?{runId:run.id,protocolId:run.days[progress.session-1].protocolId,progress}:null
}

// A course card may resume only its bound protocol. A standalone introductory
// conversation starts fresh; saved conversations remain available in the picker.
export function resolvePrimaryCoachEntry(input,card=null){
 const {accountSaving,ready,busy,error,items=[],topic,courseRunId,canResume,personaId}=input
 if(input.freshIntroduction&&topic==='introductory'&&!courseRunId)return {kind:'new'}
 const eligible=item=>canResume?canResume(item):item.personaId===personaId
 if(accountSaving&&!courseRunId&&card?.runId===null&&card.protocolId===null&&topic==='clarity_day_1'){
  // The authenticated run catalog confirmed a new course. A historical
  // unbound day-one draft can still be chosen explicitly in the archive.
  return {kind:'new'}
 }
 if(accountSaving&&card?.runId&&!courseRunId&&!card.progress.complete&&topic==='clarity_day_'+card.progress.session){
  const id='clarity_day_'+card.progress.session
  const exact=items.filter(item=>item.id===card.protocolId&&item.courseRunId===card.runId&&item.courseSessionId===id)
  if(ready&&!busy&&!error&&exact.length===1&&eligible(exact[0]))return {kind:'resume',item:exact[0]}
  return {kind:'route',day:card.progress.session,runId:card.runId}
 }
 if(!accountSaving||!ready||busy||error||courseRunId)return resolveSavedCoachSession(input)
 const unbound=items.filter(item=>!item.courseRunId)
 const matching=unbound.filter(item=>item.courseSessionId===topic)
 if(!matching.length){
  if(items.some(item=>item.courseRunId&&item.courseSessionId===topic))return {kind:'choose'}
  return resolveSavedCoachSession({...input,items:unbound})
 }
 if(input.cursor||matching.length!==1)return {kind:'choose'}
 const item=matching[0]
 return (item.activeCoachId||item.personaId)===personaId&&eligible(item)?{kind:'resume',item}:{kind:'choose'}
}

// A public course preference survives sign-in. Only the authenticated run
// catalog assigns the current day. The same intent drives the portrait and menu.
export function coachGreetingIntent({program,goalTopic,clarityDay,courseRunId,restoredTopic,accountSaving,lookup}){
 const session=(topic,entryKind='course')=>({kind:'session',topic,entryKind})
 if(goalTopic)return session(goalTopic.id)
 if(program==='acquaintance')return session(COACH_ACQUAINTANCE_ID,'acquaintance')
 if(program!=='clarity')return {kind:'program'}
 if(!clarityDay&&!courseRunId&&restoredTopic===INTRODUCTORY_COACH_SESSION_ID)
  return session(INTRODUCTORY_COACH_SESSION_ID,'free-method')
 const requested=clarityCourseId(clarityDay)||(clarityCourseDay(restoredTopic)?restoredTopic:null)
 if(!accountSaving)return {kind:'authorize',action:requested||'clarity'}
 if(lookup.status!=='ready'||!lookup.card)return {kind:'lookup',status:lookup.status}
 const {card}=lookup
 if(courseRunId&&courseRunId!==card.runId)return {kind:'lookup',status:'error'}
 if(card.progress.complete)return {kind:'completed',runId:card.runId}
 const current=clarityCourseId(card.progress.session)
 if(!current)return {kind:'lookup',status:'error'}
 // A bound route keeps its exact day. Its saved record or new-day receipt
 // will still be verified by resolvePrimaryCoachEntry and the parent.
 if(courseRunId)return clarityCourseId(clarityDay)?session(clarityCourseId(clarityDay)):{kind:'lookup',status:'error'}
 // A restored preference cannot override the authorized run's current day.
 return session(card.runId?current:clarityCourseId(clarityDay)||current)
}

// Saved legacy duration is a presentation checkpoint, not clock/entitlement
// authority. Do not interpret missing time as zero, or mark a course finished.
export function projectPrimarySessionProgress(card,entry,topic){
 const day=/^clarity_day_[123]$/.test(topic)?Number(topic.at(-1)):null
 const item=entry?.item
 if(card?.progress&&day===card.progress.session){
  if(!item&&entry?.kind!=='choose'&&entry?.kind!=='lookup')return card.progress
  if(item&&card.runId&&item.courseRunId===card.runId&&item.id===card.protocolId&&item.courseSessionId===topic)return card.progress
 }
 if(item&&item.courseSessionId===topic){
  const t=item.clarityTime
  const verified=day&&Number.isInteger(t?.elapsedSeconds)&&t.elapsedSeconds>=0&&t.elapsedSeconds<=1200&&t.remainingSeconds===1200-t.elapsedSeconds
  if(verified&&item.courseRunId)return {session:day,percent:Math.floor(t.elapsedSeconds/12),complete:false}
  if(!item.courseRunId){
   const seconds=day?(verified?t.elapsedSeconds:null):item.durationSeconds
   const elapsedSeconds=Number.isInteger(seconds)&&seconds>=0&&seconds<=7200?seconds:null
   const turnCount=Number.isInteger(item.turnCount)&&item.turnCount>0?item.turnCount:null
   if(elapsedSeconds!==null||turnCount!==null)return {elapsedSeconds,turnCount}
  }
 }
 return null
}

// A new ordinary conversation never implicitly reopens an archived draft.
// Explicit archive Continue and bound course recovery retain their existing authorization.
export function savedDraftForFreshCoachEntry({intent,owner,resumeList,canResume}){
 if(intent.kind==='free-method'&&intent.courseSessionId===INTRODUCTORY_COACH_SESSION_ID&&!intent.courseRunId)return null
 return resumeList?.owner===owner?resumeList.items.find(item=>item.courseSessionId===intent.courseSessionId&&canResume(item))??null:null
}
