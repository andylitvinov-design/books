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
 return Boolean(uuid(courseRunId)&&receipt?.courseRunId===courseRunId&&[1,2,3].includes(receipt.day)&&topic==='clarity_day_'+receipt.day&&uuid(receipt.protocolId)&&receipt.protocolId!==courseRunId)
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

// Primary CTA is not archive browsing. Use exact run/protocol, or newest
// compatible unbound draft from the server-ordered list for legacy dialogue.
export function resolvePrimaryCoachEntry(input,card=null){
 const {accountSaving,ready,busy,error,items=[],topic,courseRunId,canResume,personaId}=input
 const eligible=item=>canResume?canResume(item):item.personaId===personaId
 if(accountSaving&&card?.runId&&!courseRunId&&!card.progress.complete){
  const id='clarity_day_'+card.progress.session
  const exact=items.filter(item=>item.id===card.protocolId&&item.courseRunId===card.runId&&item.courseSessionId===id)
  if(ready&&!busy&&!error&&exact.length===1&&eligible(exact[0]))return {kind:'resume',item:exact[0]}
  return {kind:'route',day:card.progress.session,runId:card.runId}
 }
 if(!accountSaving||!ready||busy||error||courseRunId)return resolveSavedCoachSession(input)
 const matching=items.filter(item=>!item.courseRunId&&item.courseSessionId===topic)
 if(matching.length){
  const item=matching[0]
  return {kind:eligible(item)?'resume':'previousCoach',item}
 }
 return resolveSavedCoachSession({...input,items:items.filter(item=>!item.courseRunId)})
}

// Saved legacy duration is a presentation checkpoint, not clock/entitlement
// authority. Do not interpret missing time as zero, or mark a course finished.
export function projectPrimarySessionProgress(card,entry,topic){
 if(card?.progress)return card.progress
 const day=/^clarity_day_[123]$/.test(topic)?Number(topic.at(-1)):null
 const item=entry?.item
 if(item&&item.courseSessionId===topic){
  const t=item.clarityTime
  if(day&&Number.isInteger(t?.elapsedSeconds)&&t.elapsedSeconds>=0&&t.elapsedSeconds<=1200&&t.remainingSeconds===1200-t.elapsedSeconds)
   return {session:day,percent:Math.floor(t.elapsedSeconds/12),complete:false}
  if(!day&&!item.courseRunId&&Number.isInteger(item.durationSeconds)&&item.durationSeconds>=0&&item.durationSeconds<=7200)
   return {session:1,percent:Math.min(100,Math.floor(item.durationSeconds/12)),complete:false,recorded:true}
 }
 if(entry?.kind==='new'&&!item)return {session:day||1,percent:0,complete:false}
 return null
}
