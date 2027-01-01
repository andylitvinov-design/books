'use client'
import {expressRelaxCatalogIds} from '@/lib/coaching/express-relax-catalog.mjs'
import {useEffect,useMemo,useState} from 'react'
import {COACH_COURSE_IDS,coachCourseDefinition,coachCourseTitle,coachCourseDetailsHref,coachCourseEntryHref} from '@/lib/coaching/course-catalog.mjs'
import Link from 'next/link'
import CoachSessionDocumentLink from './coach-session-document-link'
import {ArrowRight,BookOpen,Briefcase,ChevronRight,Flower2,MessageCircle,Target} from 'lucide-react'
import {appFetch} from '@/lib/app/client-fetch'
import {programDaybookPath} from '@/lib/app/program-daybook-entry.mjs'
import {combineMyPageCourses} from '@/lib/app/my-page-courses.mjs'
import {CoursePurchaseHistory} from '../commerce/course-purchase-history'
import {collectJournalExport} from '@/lib/app/daybook-journal-export.mjs'
import {guideGoalV2Progress} from '@/lib/app/daybook-guide.mjs'
import {courseView,COURSE_COPY as COPY} from './my-page-course-view'
import ProfileGoalConsole,{goalList} from './profile-goal-console'
import {daybookCourseChoices,daybookGoalSessions} from '@/lib/app/my-page-daybook.mjs'
import {expressRelaxJournalProgress} from '@/lib/coaching/express-relax.mjs'
import {daybookIndependentPracticeCoaches} from '@/lib/app/my-page-daybook.mjs'
import profileStyles from './profile-personal-summary.module.css'
import styles from './my-page-courses.module.css'

const CABINET={
 en:{explore:'Explore programs',newGoal:'Create a new goal',manage:'Open course',details:'Program details',coach:'My Coach',settings:'Settings',reports:'My reports',sessions:'My sessions',videos:'MyVideo',start:'Start program'},
 ru:{explore:'Выбрать программу',newGoal:'Создать новую цель',manage:'Открыть курс',details:'О программе',coach:'Мой коуч',settings:'Настройки',reports:'Мои отчёты',sessions:'Мои сессии',videos:'MyVideo',start:'Начать программу'},
 es:{explore:'Explorar programas',newGoal:'Crear una nueva meta',manage:'Abrir curso',details:'Detalles del programa',coach:'Mi coach',settings:'Ajustes',reports:'Mis informes',sessions:'Mis sesiones',videos:'MyVideo',start:'Iniciar programa'}
}
function ProgressRing({percent,label,unknown}){
 const known=Number.isInteger(percent)&&percent>=0&&percent<=100
 return <span className={styles.ring} role={known?'progressbar':'img'} aria-label={known?label:unknown} aria-valuemin={known?0:undefined} aria-valuemax={known?100:undefined} aria-valuenow={known?percent:undefined}>
  <svg viewBox="0 0 54 54" aria-hidden="true"><circle cx="27" cy="27" r="23" className={styles.track}/>{known&&percent>0&&<circle cx="27" cy="27" r="23" pathLength="100" strokeDasharray={percent+' 100'} className={styles.fill}/>}</svg>
  <strong aria-hidden="true">{known?percent+'%':'—'}</strong>
 </span>
}
export default function MyPageCourses({locale='en',accountId,onSummary}){
 const lang=Object.hasOwn(COPY,locale)?locale:'en',t=COPY[lang]
 const [state,setState]=useState(null)
 const [retry,setRetry]=useState(0)
 const [opened,setOpened]=useState(null)
 const [goalState,setGoalState]=useState(null)
 const labels=CABINET[lang]
 useEffect(()=>{
  if(!accountId)return
  const controller=new AbortController(), options={accountId,signal:controller.signal}
  const scopedFetch=(path,body,method,opts)=>appFetch(path,body,method,{...opts,signal:controller.signal})
  ;(async()=>{
   let plan=null
   try{
    plan=await appFetch('coaching-life-plan?locale='+lang,undefined,'GET',options)
    if(controller.signal.aborted)return
    const goals=goalList(plan)
    setGoalState({owner:accountId,retry,lang,plan,loading:false,error:false,entries:goals.length?null:[],entriesError:false})
    if(!goals.length)return
    const result=await collectJournalExport(scopedFetch,accountId,()=>!controller.signal.aborted)
    if(!controller.signal.aborted)setGoalState({owner:accountId,retry,lang,plan,loading:false,error:false,entries:result.entries,entriesError:false})
   }catch{
    if(!controller.signal.aborted)setGoalState({owner:accountId,retry,lang,plan,loading:false,error:!plan,entries:null,entriesError:!!plan})
   }
  })()
  return()=>controller.abort()
 },[accountId,lang,retry])
 useEffect(()=>{setOpened(null)},[accountId])
 useEffect(()=>{
  if(!accountId)return
  const controller=new AbortController()
  const options={accountId,signal:controller.signal}
  Promise.allSettled([
   appFetch('my-page?view=courses',undefined,'GET',options),
   appFetch('clarity-course/runs',undefined,'GET',options)
  ]).then(([saved,runs])=>{
   if(controller.signal.aborted)return
   if(saved.status==='rejected'||saved.value?.accountId!==accountId||!Array.isArray(saved.value.courses)){
    setState({accountId,retry,courses:[],partial:true});return
   }
   // New Clarity run storage is independently gated. A missing route on older
   // production builds is not a reason to hide the already-owned courses.
   const catalog=runs.status==='fulfilled'&&Array.isArray(runs.value?.runs)?runs.value.runs:[]
   const catalogPartial=runs.status==='fulfilled'?runs.value?.hasMore===true||!Array.isArray(runs.value?.runs):![404].includes(runs.reason?.status)
   setState({accountId,retry,courses:combineMyPageCourses(saved.value.courses,catalog),coursePurchases:Array.isArray(saved.value.coursePurchases)?saved.value.coursePurchases:[],partial:saved.value.partial||catalogPartial})
  })
  return()=>controller.abort()
 },[accountId,retry])
 const current=accountId&&state?.accountId===accountId&&state?.retry===retry?state:null
 const goalSnapshot=accountId&&goalState?.owner===accountId&&goalState.retry===retry&&goalState.lang===lang?goalState:null
 const snapshot=useMemo(()=>goalSnapshot?{...goalSnapshot,onRetry:()=>setRetry(n=>n+1)}:null,[goalSnapshot])
 const goalRows=useMemo(()=>goalList(goalSnapshot?.plan).map(goal=>{
  const id=String(goal.id),progress=guideGoalV2Progress(goalSnapshot?.entries,id)
  return {key:'goal:'+id,kind:'goal',id,title:goal.title,state:progress?.next===null?'completed':'active',percent:progress?.percent??null,progress}
 }),[goalSnapshot])
 const root='/'+(lang==='es'?'en':lang)+'/app', localRoot='/'+lang
 const rows=useMemo(()=>[...goalRows,...(current?.courses||[])],[goalRows,current])
 // The goal workbook already reads the owner's journal. Reuse that exact
 // snapshot for Express rather than reading every page of the journal twice.
 const expressJournal=useMemo(()=>goalRows.length?{phase:goalSnapshot?.entriesError?'failed':Array.isArray(goalSnapshot?.entries)?'ready':'loading',progress:Array.isArray(goalSnapshot?.entries)?expressRelaxJournalProgress(goalSnapshot.entries,{complete:true}):null,independentCoaches:daybookIndependentPracticeCoaches(goalSnapshot?.entries)}:null,[goalRows.length,goalSnapshot])
 useEffect(()=>{
  if(!onSummary||!accountId)return
  const eligible=rows.filter(c=>!['legacy'].includes(c.kind)&&c.state!=='closed')
  const done=eligible.filter(c=>c.state==='completed').length
  const complete=Boolean(current&&!current.partial&&goalSnapshot&&!goalSnapshot.error&&!goalSnapshot.entriesError&&goalSnapshot.entries!==null)
  onSummary({owner:accountId,plan:goalSnapshot?.plan||null,planFailed:!!goalSnapshot?.error,focus:goalRows[0]?.title||null,goalCount:goalSnapshot&&!goalSnapshot.error?goalRows.length:null,done,total:eligible.length,ready:Boolean(current&&goalSnapshot),partial:Boolean(current?.partial||goalSnapshot?.error||goalSnapshot?.entriesError),active:complete?eligible.filter(c=>c.state==='active').length:null,goals:goalRows.map(g=>({id:g.id,title:g.title})),expressJournal,choices:daybookCourseChoices(rows,c=>courseView(c,lang,t),{locale:lang,goalCourseTitle:coachCourseTitle('goal',lang),goalSessionsFor:c=>daybookGoalSessions(c.id,lang,goalSnapshot?.entries)}),percent:complete&&eligible.length?Math.round(100*done/eligible.length):null})
 },[accountId,rows,current,goalSnapshot,goalRows,onSummary,lang,t,expressJournal])
 const [showAvailable,setShowAvailable]=useState(false)
 const canExplore=Boolean(current&&goalSnapshot)
 const assessment=t.assessments
 const entryAction={
  'anti-stress':{en:'Open practices',ru:'Открыть практики',es:'Abrir prácticas'},
  'anti-stress-skills':{en:'Open course',ru:'Открыть курс',es:'Abrir curso'}
 }
 const sessionUnit={ru:'сессии',en:'sessions',es:'sesiones'}[lang]
 const sessionDescription=count=>count?count+' '+(lang==='ru'&&count===8?'сессий':sessionUnit):''
 const available=[
  ...COACH_COURSE_IDS.map(id=>({
   key:'new:'+id,title:id==='self-discovery'?assessment.self:coachCourseTitle(id,lang),
   detail:id==='self-discovery'?assessment.lessons:sessionDescription(id==='express-relax'?expressRelaxCatalogIds(lang).length:coachCourseDefinition(id).sessionCount),href:coachCourseEntryHref(lang,id),
   action:id==='self-discovery'?labels.manage:entryAction[id]?.[lang]||labels.start,details:coachCourseDetailsHref(lang,id),Icon:id==='goal'?Target:id==='clarity'||id==='acquaintance'?MessageCircle:BookOpen
  })),
  {key:'new:business-efficiency',art:'business',title:assessment.business,detail:assessment.detail,href:programDaybookPath(lang,'business-efficiency'),action:labels.manage,Icon:Briefcase},
  ...(!rows.some(c=>c.kind==='reiki')?[{key:'new:reiki',title:t.reiki,href:localRoot+'/academy/principles-of-energywork',Icon:Flower2}]:[])
 ]
 function toggle(key){setOpened(previous=>previous===key?null:key)}
 const expand=(key,view,percent,status,ringLabel,content,kind)=>{
  const {Icon}=view,expanded=opened===key,region='my-course-'+encodeURIComponent(key)
  const art=view.art||(kind==='available'?key.replace('new:',''):kind)
  return <article key={key} className={styles.item} data-my-page-course={kind} data-my-page-course-key={key}>
   <button type="button" className={styles.row} aria-expanded={expanded} aria-controls={region} onClick={()=>toggle(key)}>
    <span className={styles.icon} data-course-art={art} aria-hidden="true"><Icon size={22}/></span>
    <span className={styles.description}><strong>{view.title}</strong>{view.detail&&<small>{view.detail}</small>}<span className={styles.srOnly}>{status}</span>{kind!=='available'&&Number.isInteger(percent)&&percent>=0&&percent<=100?<span className={styles.linear} aria-hidden="true"><span style={{width:percent+'%'}}/></span>:null}</span>
    {kind==='available'?<span/>:<ProgressRing percent={percent} label={ringLabel} unknown={t.unknown}/>}
    <ChevronRight size={16} aria-hidden="true" className={expanded?styles.rotated:undefined}/>
   </button>
   <div id={region} className={styles.panel} hidden={!expanded}>{expanded&&content}</div>
  </article>
 }
 return <section className={styles.courseCard} aria-label={t.title} id="my-courses" data-my-page-courses>
  <header className={styles.courseHeading}><BookOpen size={23} aria-hidden="true"/><h2>{t.title}</h2>{canExplore&&rows.length>0&&<button className={styles.seeAll} type="button" aria-expanded={showAvailable} aria-controls="my-course-discovery" onClick={()=>setShowAvailable(v=>!v)}>{labels.explore}<ArrowRight size={15}/></button>}</header>
  {!current||!goalSnapshot?<p className={profileStyles.empty} role="status">{t.loading}</p>:null}
  {rows.length>0?<div className={styles.list}>{rows.map(c=>{
    const view=courseView(c,lang,t);if(!view)return null
    const status=c.state==='saved'?t.review:t[c.state]
    const label=view.title+' · '+(c.kind==='reiki'?t.slides:c.kind==='clarity'?t.time:c.kind==='self-discovery'?({en:'Test catalogue coverage',ru:'Охват каталога тестов',es:'Cobertura del catálogo'}[lang]):t.progress)
    const action=<Link href={view.href} prefetch={false} className={styles.resume} data-my-course-resume>{c.state==='completed'||c.state==='saved'||c.state==='closed'?labels.manage:status}<ArrowRight size={18} aria-hidden="true"/></Link>
    let content=action
    if(c.kind==='goal')content=<ProfileGoalConsole key={c.id} locale={lang} root={localRoot+'/app'} accountId={accountId} selectedGoalId={c.id} cabinetSnapshot={snapshot}/>
    else if(c.kind==='self-discovery')content=<>{action}
     <Link className={styles.secondary} href={view.href+'&tab=results'} prefetch={false}>{assessment.results}<ArrowRight size={16}/></Link>
     <Link className={styles.secondary} href={view.historyHref} prefetch={false}>{assessment.history}<ArrowRight size={16}/></Link>
    </>
    else if(c.kind==='clarity'||c.kind==='legacy'&&c.group==='clarity')content=<>{action}<Link className={styles.secondary} href={coachCourseDetailsHref(lang,'clarity')} prefetch={false}>{labels.details}<ArrowRight size={16}/></Link></>
    return expand(c.key,view,c.percent,status,label,content,c.kind)
  })}</div>:canExplore&&!current.partial&&!goalSnapshot.error&&<p className={profileStyles.empty}>{t.empty}</p>}
  {current?.coursePurchases?.length>0&&<CoursePurchaseHistory locale={lang} orders={current.coursePurchases}/>}
  {(current?.partial||goalSnapshot?.error||goalSnapshot?.entriesError)&&<div className={styles.notice} role="status">{t.partial} <button type="button" onClick={()=>setRetry(n=>n+1)}>{t.retry}</button></div>}
  {canExplore&&<div id="my-course-discovery" className={styles.discovery} hidden={rows.length>0&&!showAvailable}>
   <h3>{labels.explore}</h3>
   <Link className={styles.secondary} href={localRoot+'/app/daybook?start=vector&goalVersion=2'} prefetch={false}>{labels.newGoal}<ArrowRight size={16}/></Link>
   <div className={styles.list}>{available.map(item=>{
    const content=<><CoachSessionDocumentLink className={styles.resume} href={item.href}>{item.action||labels.start}<ArrowRight size={18}/></CoachSessionDocumentLink>{item.details&&item.details!==item.href&&<Link className={styles.secondary} href={item.details} prefetch={false}>{labels.details}<ArrowRight size={16}/></Link>}</>
    return expand(item.key,item,null,'','',content,'available')
   })}</div>
   <Link href={root+'/course?view=courses'} prefetch={false} className={profileStyles.more}>{t.all}<ArrowRight size={16} aria-hidden="true"/></Link>
  </div>}
 </section>

}
