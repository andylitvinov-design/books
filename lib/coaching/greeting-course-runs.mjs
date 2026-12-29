import {projectCourseSession} from '../coach-course-session-progress.mjs'
import {summarizeAntiStressRuns} from '../app/my-page-courses.mjs'
import {clarityResumeRunId,validClarityRunSummary} from './clarity-resume-scope.mjs'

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

const enrollmentKinds=new Set(['growth','reiki','business','business-coaching','therapy','self-discovery'])
const enrollmentStates=new Set(['setup','active','paused','completed'])

export function greetingOwnedEnrollments(data,accountId){
  if(!accountId||data?.accountId!==accountId){
    const error=new Error('ACCOUNT_CHANGED')
    error.status=409
    throw error
  }
  if(!Array.isArray(data.courses)||[data.businessNextCursor,data.therapyNextCursor].some(cursor=>cursor!=null&&!clarityResumeRunId(cursor)))throw Error('INVALID_COURSE_HISTORY')
  const courses=data.courses.filter(card=>card&&enrollmentKinds.has(card.kind)&&enrollmentStates.has(card.state))
  return {courses,businessCursor:data.businessNextCursor??null,therapyPresentation:data.therapyPresentation,therapyCursor:data.therapyNextCursor??null,incomplete:data.courseHistoryIncomplete??data.partial===true}
}

function additionalTherapyPage(data,before){
  if(!Array.isArray(data?.runs)||data.runs.length>20||!Object.hasOwn(data,'nextCursor'))throw Error('INVALID_THERAPY_HISTORY')
  let previous=before
  for(const run of data.runs){
    if(!clarityResumeRunId(run?.id)||run.id>=previous)throw Error('INVALID_THERAPY_HISTORY')
    previous=run.id
  }
  if(data.nextCursor!==null&&(data.runs.length!==20||data.nextCursor!==previous))throw Error('INVALID_THERAPY_CURSOR')
  return {courses:summarizeAntiStressRuns(data.runs),therapyCursor:data.nextCursor,incomplete:false}
}

function appendNewCards(previous,incoming,key){
  const seen=new Set(previous.map(card=>card[key]))
  return [...previous,...incoming.filter(card=>{
    if(seen.has(card[key]))return false
    seen.add(card[key])
    return true
  })]
}

export async function readGreetingCourseHistory(fetchPage,accountId,signal,previous=null){
  // Pagination is an owner-scoped continuation, not just a set of cursors.
  // Never append another account's retained cards, even with no next page.
  if(!accountId||previous&&previous.accountId!==accountId){
    const error=new Error('ACCOUNT_CHANGED')
    error.status=409
    throw error
  }
  if(signal?.aborted)throw signal.reason??new DOMException('Aborted','AbortError')
  const options={accountId,signal}
  const get=path=>fetchPage(path,undefined,'GET',options)
  const clarityBefore=previous?.nextCursor
  const therapyBefore=previous?.therapyCursor
  const businessBefore=previous?.businessCursor
  const clarity=!previous||clarityBefore
    ?get('clarity-course/runs'+(clarityBefore?'?before='+clarityBefore:'')).then(data=>{
      const page=greetingRunPage(data,clarityBefore)
      if(!page)throw Error('INVALID_CLARITY_HISTORY')
      return page
    }):null
  const owned=!previous?get('my-page?view=enrollments').then(data=>greetingOwnedEnrollments(data,accountId))
    :therapyBefore?get('anti-stress/session?view=catalog&before='+encodeURIComponent(therapyBefore)).then(data=>additionalTherapyPage(data,therapyBefore)):null
  const business=previous&&businessBefore?get('my-page?view=enrollments&beforeBusiness='+encodeURIComponent(businessBefore)).then(data=>{
    const page=greetingOwnedEnrollments(data,accountId)
    if(page.businessCursor&&page.businessCursor>=businessBefore)throw Error('INVALID_BUSINESS_CURSOR')
    return page
  }):null
  const [clarityResult,ownedResult,businessResult]=await Promise.allSettled([clarity,owned,business])
  if(signal?.aborted)throw signal.reason??new DOMException('Aborted','AbortError')
  const failed=[clarityResult,ownedResult,businessResult].filter(result=>result.status==='rejected')
  const denied=failed.find(result=>[401,403,409].includes(result.reason?.status))
  if(denied)throw denied.reason
  const next={cards:previous?.cards||[],owned:previous?.owned||[],nextCursor:clarityBefore??null,therapyCursor:therapyBefore??null,businessCursor:businessBefore??null,incomplete:previous?.incomplete||false}
  if(clarityResult.value){
    next.cards=appendNewCards(next.cards,clarityResult.value.cards,'id')
    next.nextCursor=clarityResult.value.nextCursor
  }
  if(ownedResult.value){
    next.owned=appendNewCards(next.owned,ownedResult.value.courses,'key')
    next.therapyCursor=ownedResult.value.therapyCursor
    if(!previous)next.businessCursor=ownedResult.value.businessCursor
    next.incomplete=next.incomplete||ownedResult.value.incomplete
  }
  if(businessResult.value){
    next.owned=appendNewCards(next.owned,businessResult.value.courses,'key')
    next.businessCursor=businessResult.value.businessCursor
  }
  return {accountId,...next,therapyPresentation:ownedResult.value?.therapyPresentation??previous?.therapyPresentation,incomplete:next.incomplete||failed.length>0}
}
