import {coachPromotionalPricing} from '../coaching/course-promotional-pricing.mjs'
import {EXPRESS_RELAX_LESSONS,expressRelaxNoteClosed} from '../coaching/express-relax.mjs'
import {readProgressEvent} from './personal-progress-events.mjs'
import {assignedProgressRecords} from './personal-progress-assigned.mjs'
import {registeredPractice} from '../coaching/practice-intelligence.mjs'
import {expressRelaxSessionHref,expressRelaxExercisesHref} from '../coaching/express-relax-completion.mjs'
import {expressRelaxCatalogIds} from '../coaching/express-relax-catalog.mjs'
import {FRESH_EXPRESS_SCENARIO_RELEASE,resolveExpressScenarioRelease} from '../coaching/express-scenario-releases.mjs'
import {expressIndependentModule} from '../coaching/express-relax-independent-practices.mjs'
import {getCoachPersona,localCoachText} from '../coaching/persona-registry.mjs'
import {coachCourseDefinition,coachCourseEntryHref,coachCourseDetailsHref} from '../coaching/course-catalog.mjs'
import {GOAL_V2_WEEKS,goalV2TapPractice} from '../coaching/my-goal-v2.mjs'
import {guideRecords,parseGuideEntry} from './daybook-guide.mjs'
import {goalV2DaybookHref} from '../profile/profile-daybook-route.mjs'

const goalUuid=id=>typeof id==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)

/** The original 8 × 3 workbook is the sole practice/progress source.
 * Completion here means a saved practice, NOT a completed voice session. */
export function daybookGoalSessions(goalId,locale,entries){
 if(!goalUuid(goalId)||!Array.isArray(entries))return []
 const lang=['en','ru','es'].includes(locale)?locale:'en'
 return GOAL_V2_WEEKS.map(week=>{
  const practices=week.steps.map((step,i)=>({
   key:week.id+':'+step.id,number:i+1,title:step.title[lang],
   hint:goalV2TapPractice(week.id,step.id,lang)?.steps?.[0]?.prompt||'',
   href:goalV2DaybookHref('/'+lang+'/app',goalId,week.number,i+1),
   completed:parseGuideEntry(guideRecords(entries,goalId,week.id,1,step.id)[0])?.completed===true,
   minutes:null
  }))
  return {number:week.number,title:week.title[lang],practices,done:practices.filter(p=>p.completed).length,total:practices.length,
   sessionHref:'/'+lang+'/my-coach?goalCourse=goal_v2_'+week.number}
 })
}

/** Selection is local to a course; never select a session from another goal. */
export function daybookSelectedSession(course,requested){
 const sessions=Array.isArray(course?.sessions)?course.sessions:[]
 if(!sessions.length)return null
 return sessions.find(s=>s.number===requested)||sessions.find(s=>s.number===course.defaultSession)||sessions[0]
}

/** Dashboard intent only; never change the established exercise routes. */
export function myPageTab(section=''){
 return ['', 'daybook','my-journal','my-page-entry','my-daybook-resources'].includes(section)?'daybook':'live'
}
export function daybookCourseChoices(rows,viewFor,{locale='en',goalSessionsFor=()=>[],goalCourseTitle=null}={}){
 return (Array.isArray(rows)?rows:[]).filter(c=>(c?.state==='active'||c?.kind==='goal'&&c.state==='completed'&&c.progress?.next===null)&&['goal','growth','clarity','therapy','business-coaching','business'].includes(c.kind)&&
 (c.kind!=='goal'||Boolean(c.progress?.next)||c.progress?.next===null)).sort((a,b)=>Number(a.state==='completed')-Number(b.state==='completed')).flatMap(c=>{
  const view=viewFor(c)
  if(!view?.title||typeof view.href!=='string'||!view.href.startsWith('/')||view.href.startsWith('//'))return []
  const href=c.kind==='growth'?view.href.replace('?view=courses&courseId=','?courseId='):view.href
  const root='/'+(['en','ru','es'].includes(locale)?locale:'en')
  const goal=c.kind==='goal'
  const week=c.progress?.next?.week??(goal&&c.progress?.next===null?8:null)
  const sessions=goal?goalSessionsFor(c):[]
  const selectedSession=sessions.find(s=>s.number===week)||null
  const growth=c.kind==='growth'
  const clarity=c.kind==='clarity'&&[1,2,3].includes(c.day)
  const sessionHref=goal&&Number.isInteger(week)&&week>=1&&week<=8
    ?root+'/my-coach?goalCourse=goal_v2_'+week
    :clarity?root+'/my-coach?clarityDay='+c.day+'&courseRunId='+encodeURIComponent(c.id)
    :growth?href+'&practice=today':href
  return [{key:c.key,id:c.id||null,kind:c.kind,catalogId:c.courseId||(c.kind==='therapy'?'anti-stress':c.kind),title:goal&&goalCourseTitle?goalCourseTitle:view.title,choiceLabel:goal&&goalCourseTitle?view.title:null,detail:view.detail,href,goalId:goal?c.id:null,
   sessionHref,sessionKind:goal||clarity?'live':growth?'practice':c.kind==='therapy'?'archive':'course',
   exerciseHref:goal||growth?href:null,practices:selectedSession?.practices||[],sessions,defaultSession:week}]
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

/** Topic only, not a guessed private record or goal binding. */
export function daybookGoalProtocolTopic(value){return typeof value==='string'&&/^[1-8]$/.test(value)?'goal_v2_'+value:null}

/** The public default is independent of existing goal enrolments. Progress comes
 * from the client's own reviewed practice notes, not timer or voice completion. */
export const DAYBOOK_DEFAULT_COURSE='catalog:express-relax'
const langFor=locale=>['en','ru','es'].includes(locale)?locale:'en'
const expressTitle={en:'Express Relax',ru:'Экспресс-релакс',es:'Relajación exprés'}
// Archived Seven Arts workbook and the current public release are different
// inventories. Do not extend the denominator or attribute a new clock to saved notes.
const freshMinutes=(locale,coachId)=>{
 const seconds=resolveExpressScenarioRelease(coachId,locale,FRESH_EXPRESS_SCENARIO_RELEASE)?.durationSeconds
 return Number.isSafeInteger(seconds)&&seconds>0&&seconds%60===0?seconds/60:null
}
function expressDetail(lang,count){
 const ids=expressRelaxCatalogIds(lang),minutes=ids.map(id=>freshMinutes(lang,id)),uniform=minutes.length&&minutes[0]!==null&&minutes.every(n=>n===minutes[0])
 const journal={en:count+' Daybook lessons',ru:count+' занятий в дневнике',es:count+' lecciones del diario'}[lang]
 if(!uniform)return journal+({en:' · independent practice',ru:' · самостоятельная практика',es:' · práctica independiente'}[lang])
 return journal+({en:' · current live course: ',ru:' · текущий голосовой курс: ',es:' · curso actual: '}[lang])+ids.length+' × '+minutes[0]+({en:' min',ru:' мин',es:' min'}[lang])
}
// Only a known not-yet-saved fresh entry gets current-release timing. An
// earlier resumed/completed/unknown protocol retains its original clock.
export function daybookExpressSessionCaption(locale,session,status){
 const lang=langFor(locale),base={en:'Coach session',ru:'Сессия с коучем',es:'Sesión con tu coach'}[lang]
 const minutes=freshMinutes(lang,session?.coachId)
 return status?.live===false&&Array.isArray(session?.notes)&&!session.notes.length&&minutes!==null
  ?base+({en:' · New: ',ru:' · Новая: ',es:' · Nueva: '}[lang])+minutes+({en:' min',ru:' мин',es:' min'}[lang]):base
}
export function daybookExpressCourse(locale,progress=null,independentCoaches=null){
 const lang=langFor(locale),href='/'+lang+'/app/daybook?program=express-relax'
 const sessions=EXPRESS_RELAX_LESSONS.map((lesson,index)=>{
  const row=progress?.lessons?.find(item=>item.lesson.id===lesson.id)
  const reviewed=Boolean(row?.reviewed),done=progress?.complete?Number(reviewed):reviewed?1:null
  const practiceDone=Array.isArray(independentCoaches)?independentCoaches.includes(lesson.coachId):null
  const registered=registeredPractice(lesson.id),practicePlan=expressIndependentModule(lesson.coachId,lang)
  const practice={key:lesson.id,number:1,title:lesson.title[lang],hint:practicePlan?.description||lesson.description[lang],exerciseCount:practicePlan?.exercises.length??null,independentPracticeEdition:practicePlan?.edition??null,href:expressRelaxExercisesHref(lang,lesson.coachId),completed:practiceDone===true,minutes:3,practiceId:registered?.practiceId??null,resourceId:registered?.resourceId??null,practiceVersion:registered?.version??null,guidedTargetSeconds:registered?.durationSeconds??null}
  return {number:index+1,lessonId:lesson.id,coachId:lesson.coachId,freshLiveMinutes:freshMinutes(lang,lesson.coachId),coachName:localCoachText(getCoachPersona(lesson.coachId).name,lang),sessionTitle:lesson.title[lang],title:localCoachText(getCoachPersona(lesson.coachId).name,lang)+' · '+lesson.title[lang],practices:[practice],done,total:1,practiceDone,sessionClosed:Boolean(row?.notes?.some(expressRelaxNoteClosed)),notes:row?.notes||[],sessionHref:expressRelaxSessionHref(lang,lesson.coachId)}
 })
 return {key:DAYBOOK_DEFAULT_COURSE,id:'express-relax',kind:'express-relax',title:expressTitle[lang],detail:expressDetail(lang,sessions.length),href,sessionKind:'live',sessions,defaultSession:sessions.find(s=>s.done!==1)?.number||sessions.length}
}
/** Owner-approved Daybook menu. Selection is a display preference, not enrolment
 * or payment. Existing goal workbooks, progress and purchases retain their own
 * routes and records; they must not expand this public product picker. */
export function daybookPickerChoices(_owned,locale,progress=null,independentCoaches=null){
 const lang=langFor(locale),root='/'+lang
 const express=daybookExpressCourse(lang,progress,independentCoaches)
 const promotion=coachPromotionalPricing(express.id,lang)
 const sessions={en:'sessions',ru:'сессий',es:'sesiones'}[lang]
 const lessons={en:'lessons',ru:'занятий',es:'lecciones'}[lang]
 const discovery={
  key:'catalog:self-discovery',id:'self-discovery',kind:'catalog',
  title:{en:'Self Discovery',ru:'Самопознание',es:'Autoconocimiento'}[lang],
  detail:coachCourseDefinition('self-discovery').sessionCount+' '+lessons,
  href:coachCourseDetailsHref(lang,'self-discovery'),
  sessionHref:coachCourseEntryHref(lang,'self-discovery'),sessionKind:'course'
 }
 // Use the existing public offer landings, including their enrollment gates.
 // Do not route either Pro offer into a legacy goal or anti-stress session.
 const pro=(id,title,count)=>({key:'catalog:'+id,id,kind:'catalog',title,detail:count+' '+sessions,href:root+'/my-coach/programs/'+id,sessionKind:'course'})
 return [discovery,promotion?{...express,promotion}:express,
  pro('advanced-anti-stress','Pro: Relax Program',8),
  pro('dreams-coaching','Pro: Dreams Coaching',6)]
}
export function daybookCurrentCourse(choices,requested){
 return choices.find(c=>c.key===requested)||choices.find(c=>c.key===DAYBOOK_DEFAULT_COURSE)||null
}
export function daybookExpressProtocolTopic(coachId){
 return EXPRESS_RELAX_LESSONS.find(lesson=>lesson.coachId===coachId)?.id||null
}

// Separate self-reported independent practice from reviewed voice-session feedback.
// The caller provides a complete, owner-scoped journal snapshot.
export function daybookIndependentPracticeCoaches(entries){
 if(!Array.isArray(entries))return null
 return [...new Set([...entries.map(readProgressEvent).filter(e=>e?.type==='practice').map(e=>e.coachId),...assignedProgressRecords(entries).records.filter(r=>r.status==='completed').map(r=>r.coachId)])]
}
export function daybookPrimaryPractice(practices){
 if(!Array.isArray(practices))return null
 return practices.find(p=>p?.completed!==true&&p?.href)||practices.find(p=>p?.href)||null
}
export function daybookRailPracticeState(session){
 if(!session)return null
 if(Object.hasOwn(session,'practiceDone'))return session.practiceDone===true?true:session.practiceDone===false?false:null
 return Number.isInteger(session.done)&&Number.isInteger(session.total)&&session.total>0?session.done===session.total:null
}

/** The journey displays two independent saved signals. Unknown is never complete. */
export function daybookJourneyProgress(sessions,liveKnown=false){
 const rows=sessions.map(s=>{
  const live=s.sessionClosed===true?true:liveKnown?false:null
  const practice=s.practiceDone===true?true:s.practiceDone===false?false:null
  return {number:s.number,live,practice,complete:live===true&&practice===true}
 })
 return {rows,completed:rows.filter(s=>s.complete).length,allKnown:rows.every(s=>s.live!==null&&s.practice!==null),current:rows.find(s=>!s.complete)?.number??rows.at(-1)?.number??null}
}
