import {projectCourseSession} from '../coach-course-session-progress.mjs'
import {validClarityRunSummary} from './clarity-resume-scope.mjs'

// The authenticated enrollment clock owns both the course and each day’s time.
export function greetingRunPage(data,before=null){
  if(!Array.isArray(data?.runs)||data.runs.length>20||typeof data.hasMore!=='boolean')return null
  const seen=new Set(),cards=[]
  let previous=before??Infinity
  for(const run of data.runs){
    if(!validClarityRunSummary(run,run?.id)||run.ordinal>=previous||seen.has(run.id))return null
    const progress=projectCourseSession({complete:run.status==='completed',currentDay:run.currentDay,days:run.days})
    if(!progress)return null
    previous=run.ordinal
    seen.add(run.id)
    for(const day of run.days){if(seen.has(day.protocolId))return null;seen.add(day.protocolId)}
    const targetMs=run.days.reduce((total,day)=>total+day.elapsedMs+day.remainingMs,0)
    cards.push({id:run.id,ordinal:run.ordinal,complete:progress.complete,day:progress.session,
      percent:Math.floor(100*run.totalElapsedMs/targetMs),elapsedMs:run.totalElapsedMs,targetMs,
      days:run.days.map(day=>({...day,percent:Math.floor(100*day.elapsedMs/(day.elapsedMs+day.remainingMs))}))})
  }
  if(data.hasMore?cards.length!==20||data.nextCursor!==previous:data.nextCursor!==null)return null
  return {cards,nextCursor:data.nextCursor}
}
