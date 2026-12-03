/** Dashboard intent only; never change the established exercise routes. */
export function myPageTab(section=''){
 return ['', 'daybook','my-journal','my-page-entry','my-daybook-resources'].includes(section)?'daybook':'live'
}
export function daybookCourseChoices(rows,viewFor,{locale='en',goalPracticesFor=()=>[],goalCourseTitle=null}={}){
 return (Array.isArray(rows)?rows:[]).filter(c=>c?.state==='active'&&['goal','growth','clarity','therapy','business-coaching','business'].includes(c.kind)&&
 (c.kind!=='goal'||Boolean(c.progress?.next))).flatMap(c=>{
  const view=viewFor(c)
  if(!view?.title||typeof view.href!=='string'||!view.href.startsWith('/')||view.href.startsWith('//'))return []
  const href=c.kind==='growth'?view.href.replace('?view=courses&courseId=','?courseId='):view.href
  const root='/'+(['en','ru','es'].includes(locale)?locale:'en')
  const week=c.progress?.next?.week
  const goal=c.kind==='goal'
  const growth=c.kind==='growth'
  const clarity=c.kind==='clarity'&&[1,2,3].includes(c.day)
  const sessionHref=goal&&Number.isInteger(week)&&week>=1&&week<=8
    ?root+'/my-coach?goalCourse=goal_v2_'+week
    :clarity?root+'/my-coach?clarityDay='+c.day+'&courseRunId='+encodeURIComponent(c.id)
    :growth?href+'&practice=today':href
  return [{key:c.key,id:c.id||null,kind:c.kind,title:goal&&goalCourseTitle?goalCourseTitle:view.title,detail:view.detail,href,goalId:goal?c.id:null,
   sessionHref,sessionKind:goal||clarity?'live':growth?'practice':c.kind==='therapy'?'archive':'course',
   exerciseHref:goal||growth?href:null,practices:goal?goalPracticesFor(c):[]}]
 })
}
export function pendingDaybookActions(actions){
 return (Array.isArray(actions)?actions:[]).filter(a=>a?.id&&typeof a.description==='string'&&a.description.trim()&&['accepted','active'].includes(a.status)&&typeof a.clientConfirmedAt==='string'&&Number.isFinite(Date.parse(a.clientConfirmedAt)))
}

/** Only IDs already read from the authenticated plan are used in navigation. */
export function daybookActionHref(root,action){
 const id=action?.goalId
 return root+'/my-coaching-plan'+(typeof id==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)?'?goal='+encodeURIComponent(id):'')
}

/** A completed, paused or mismatched lesson never becomes a pending task. */
export function daybookTodayGrowthPractice(value,course){
 if(course?.kind!=='growth'||!course.id||value?.courseId!==course.id||value.readOnly||value.requiresTarget||
    value.cycle?.status!=='active'||value.currentSession||!value.lesson?.id)return null
 const title=value.lesson.title||value.lesson.journey?.heading
 if(typeof title!=='string'||!title.trim()||!course.sessionHref)return null
 const minutes=value.lesson.durationMinutes
 return {key:value.lesson.id,title:title.trim(),href:course.sessionHref,minutes:Number.isFinite(minutes)&&minutes>0&&minutes<=180?minutes:null}
}
