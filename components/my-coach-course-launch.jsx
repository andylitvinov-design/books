'use client'

import {useEffect,useRef,useState} from 'react'
import Link from 'next/link'
import CoachSessionDocumentLink from './app/coach-session-document-link'
import dynamic from 'next/dynamic'
import {GOAL_V2_GROUP,goalV2Blueprint} from '@/lib/coaching/my-goal-v2.mjs'
import {CLARITY_COURSE_SECONDS} from '@/lib/coaching/clarity-course.mjs'
import {COACH_ACQUAINTANCE_TARGET_SECONDS} from '@/lib/coaching/coach-acquaintance.mjs'
import {ArrowLeft,ArrowRight,PlayCircle} from 'lucide-react'
import {PUBLIC_COACH_RAIL_IDS,getCoachPersona,localCoachText} from '@/lib/coaching/persona-registry.mjs'
import {coachCourseLaunchHref,normalizeLaunchCoach} from '@/lib/coach-course-launch.mjs'
import {coachCourseEntryHref} from '@/lib/coaching/course-catalog.mjs'
import {clarityCoachHref} from '@/lib/coaching/clarity-course.mjs'
import MyCoachHero,{MyCoachMotionMedia} from './my-coach-hero'
import catalogStyles from './my-coach-catalog.module.css'
import heroStyles from './my-coach-mira-landing.module.css'
import styles from './my-coach-course-launch.module.css'
import MyCoachCourseDirectory,{courseCoachPortrait} from './my-coach-course-directory'
import {appFetch} from '@/lib/app/client-fetch'
import {projectCourseSession} from '@/lib/coach-course-session-progress.mjs'
import {programDaybookPath} from '@/lib/app/program-daybook-entry.mjs'
import {CourseCartButton} from './commerce/course-cart-button'
import {coachCourseOffer} from '@/lib/commerce/course-cart.mjs'
import CourseLanding from './course-landing'
import {deepAntiStressCopy} from '@/lib/coaching/deep-anti-stress-product.mjs'


const AntiStressSkillsCourse=dynamic(()=>import('./anti-stress-skills-course'))
const landingSteps={
 en:{coach:[['Choose your coach','Meet the coaches and choose the person whose approach suits you.'],['Explore your topic','Use the course session plan to reflect on what matters to you.'],['Take the next step','Review your insights and choose a practical action.']],self:[['Open the course','Start with the first topic or return to your existing course.'],['Explore and practise','Follow the instructions at your own pace.'],['Reflect','Notice what you learned and take it into everyday life.']],deep:[['Check in','Notice your state and choose a manageable focus.'],['Find your tools','Explore a supportive anchor and adapt a regulation practice.'],['Integrate','Choose a realistic way to use your resources in daily life.']]},
 ru:{coach:[['Выберите коуча','Познакомьтесь с коучами и выберите подходящий вам стиль.'],['Исследуйте тему','Следуйте плану сессий, чтобы осмыслить важный для вас запрос.'],['Следующий шаг','Подведите итоги и выберите посильное действие.']],self:[['Откройте курс','Начните с первой темы или вернитесь к своему курсу.'],['Исследуйте и практикуйте','Следуйте инструкциям в удобном темпе.'],['Осмыслите','Отметьте новые наблюдения и перенесите их в повседневную жизнь.']],deep:[['Оцените состояние','Заметьте своё состояние и выберите посильный фокус.'],['Найдите свои инструменты','Исследуйте опору и адаптируйте практику саморегуляции.'],['Интегрируйте','Выберите реальный способ использовать ресурсы в повседневной жизни.']]},
 es:{coach:[['Elige tu coach','Conoce a los coaches y elige un estilo adecuado para ti.'],['Explora el tema','Sigue el plan de sesiones para reflexionar sobre lo que te importa.'],['Da el siguiente paso','Revisa tus ideas y elige una acción práctica.']],self:[['Abre el curso','Empieza por el primer tema o vuelve a tu curso.'],['Explora y practica','Sigue las instrucciones a tu ritmo.'],['Reflexiona','Observa lo aprendido y llévalo a la vida cotidiana.']],deep:[['Observa tu estado','Elige un objetivo manejable.'],['Encuentra tus herramientas','Explora un apoyo y adapta una práctica de regulación.'],['Integra','Elige una manera realista de utilizar tus recursos a diario.']]}
}
const localizedLandingSteps=(lang,mode)=>(landingSteps[lang]||landingSteps.en)[mode].map(([title,description])=>({title,description}))

const progressWords={
 en:{unknown:'Session progress unavailable',known:(n,p)=>'Session '+n+': '+p+'% of 20 minutes',complete:'Course time completed',resume:'Continue Session {session} with {name}'},
 ru:{unknown:'Прогресс сессии недоступен',known:(n,p)=>'Сессия '+n+': '+p+'% от 20 минут',complete:'Время курса пройдено',resume:'Продолжить сессию {session} · {name}'},
 es:{unknown:'Progreso de sesión no disponible',known:(n,p)=>'Sesión '+n+': '+p+'% de 20 minutos',complete:'Tiempo del curso completado',resume:'Continuar sesión {session} con {name}'}
}
function useCourseSessionProgress(courseId,count,available){
 const [value,setValue]=useState(null)
 useEffect(()=>{
  if(courseId!=='clarity'||!available)return
  let stopped=false,controller
  async function load(){
   controller?.abort()
   const request=new AbortController();controller=request
   setValue(null)
   try{
    const boot=await appFetch('bootstrap?view=portrait',undefined,'GET',{signal:request.signal})
    if(stopped||request.signal.aborted)return
    const data=await appFetch('clarity-course/clock',undefined,'GET',{accountId:boot.account.id,signal:request.signal})
    if(!stopped&&!request.signal.aborted&&Object.hasOwn(data,'clock'))setValue(projectCourseSession(data.clock,count))
   }catch{/* Guest, gated clock or unreadable status: unknown, not fabricated progress. */}
  }
  function visibility(){if(document.visibilityState==='hidden'){controller?.abort();setValue(null)}else void load()}
  function restore(e){if(e.persisted)void load()}
  if(document.visibilityState!=='hidden')void load()
  document.addEventListener('visibilitychange',visibility)
  window.addEventListener('pageshow',restore)
  return()=>{stopped=true;controller?.abort();document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pageshow',restore)}
 },[courseId,count,available])
 return value
}
function SessionProgressRing({progress,lang}){
 const t=progressWords[lang]||progressWords.en
 const label=progress?(progress.complete?t.complete:t.known(progress.session,progress.percent)):t.unknown
 return <div className={styles.sessionRing} role="img" aria-label={label} title={label} data-course-session-progress={progress?.percent??'unknown'}>
  <svg viewBox="0 0 64 64" aria-hidden="true" className={styles.sessionRingSvg}>
   <circle cx="32" cy="32" r="28" fill="none" stroke="currentColor" strokeOpacity=".25" strokeWidth="4"/>
   {progress&&<circle cx="32" cy="32" r="28" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" pathLength="100" strokeDasharray={progress.percent+' 100'} transform="rotate(-90 32 32)"/>}
  </svg>
  <span>S{progress?.session??'—'}</span><strong>{progress?progress.percent+'%':'—'}</strong>
 </div>
}
export default function MyCoachCourseLaunch({launch,initialCoach='mira'}){
 const {lang,course,copy}=launch
 const deep=course.id==='anti-stress'?deepAntiStressCopy(lang):null
 const paidOffer=coachCourseOffer(course.id,lang)
 const [selectedId,setSelectedId]=useState(()=>normalizeLaunchCoach(initialCoach))
 const activation=useRef(null)
 const [all,setAll]=useState(false)
 const stage=useRef(null),directoryTrigger=useRef(null)
 const progress=useCourseSessionProgress(course.id,course.count,course.available)
 const selected=getCoachPersona(selectedId)
 const name=localCoachText(selected.name,lang)
 const courseEntry=coachCourseEntryHref(lang,course.id,selected.id)
 const resumeClarity=course.id==='clarity'&&progress&&!progress.complete&&(progress.percent>0||progress.session>1)
 const selfGuided=['anti-stress','anti-stress-skills','self-discovery'].includes(course.id)
 const startHref=resumeClarity?clarityCoachHref(courseEntry,progress.session):courseEntry
 const actionLabel=course.id==='clarity'?(resumeClarity?progressWords[lang].resume.replace('{session}',progress.session):copy.start).replace('{name}',name):
  course.id==='acquaintance'?copy.meetAction:course.id==='goal'?copy.session:course.id==='anti-stress'?copy.practice:copy.open
 function choose(id){
  activation.current?.activate(id)
  if(id!==selectedId)setSelectedId(id)
  if(all){setAll(false);stage.current?.scrollIntoView({block:'nearest',behavior:'auto'})}
 }
 if(deep)return <CourseLanding lang={lang} id={course.id} title={course.title} tagline={deep.tagline} description={deep.intro} price={course.price} count={course.count} minutes={15} rows={deep.sessions.map((session,index)=>({...session,id:'deep-'+(index+1)}))} programTitle={deep.results} startHref={startHref} startLabel={deep.start} steps={localizedLandingSteps(lang,'deep')} footer={<div data-deep-antistress-intro><p>{deep.express}</p><p>{deep.deep}</p><p>{deep.note}</p></div>}/>

 if(course.id==='anti-stress-skills')return <AntiStressSkillsCourse lang={lang}/>
 const rows=course.id==='goal'?GOAL_V2_GROUP.sessions.map(row=>({id:row.id,title:row.title[lang],description:row.description[lang],result:row.outcome[lang],minutes:goalV2Blueprint(row.id,lang)?.durationSeconds/60})):course.rows.map((row,index)=>({...row,id:row.id||course.id+'-'+(index+1)}))
 const goalDurations=course.id==='goal'?rows.map(row=>row.minutes):[]
 const goalMinutes=goalDurations.length&&goalDurations.every(n=>Number.isFinite(n)&&n>0&&n===goalDurations[0])?goalDurations[0]:null
 const minutes=course.id==='clarity'?CLARITY_COURSE_SECONDS/60:course.id==='goal'?goalMinutes:course.id==='acquaintance'?COACH_ACQUAINTANCE_TARGET_SECONDS/60:null
 const showCoach=!selfGuided
 const canOpen=Boolean(startHref||paidOffer)
 const navigation=(
   <div className={styles.courseNav} data-course-nav>
    <Link href={'/'+lang+'/my-coach'} className={styles.back} prefetch={false}><ArrowLeft size={19} aria-hidden="true"/>{copy.back}</Link>
    {course.available&&course.id==='clarity'&&<Link href={programDaybookPath(lang,course.id)} className={styles.back} data-course-daybook prefetch={false}>{copy.daybook}<ArrowRight size={19} aria-hidden="true"/></Link>}
   </div>
 )
 const topContent=(
   <header className={[catalogStyles.brandHeader,heroStyles.stickyHeader,styles.header].join(' ')}>
    <Link href={'/'+lang} className={catalogStyles.brand} aria-label="Holistic House" prefetch={false}><span className={catalogStyles.brandMark} aria-hidden="true"/><span>Holistic House<sup>®</sup></span></Link>
    <div className={heroStyles.brandControls}>
     <label className={heroStyles.localePill}><span className={heroStyles.srOnly}>{copy.language}</span><select value={lang} onChange={e=>window.location.assign(coachCourseLaunchHref(e.target.value,course.id,selectedId))}><option value="en">EN</option><option value="ru">RU</option><option value="es">ES</option></select></label>
     <button type="button" className={heroStyles.helpPill} aria-label="iHelp" onClick={()=>{const nativeHelp=document.querySelector('[data-hh-ihelp-trigger]');if(nativeHelp instanceof HTMLElement)nativeHelp.click();else window.location.assign('/'+lang+'/contact')}}><span aria-hidden="true">ⓘ</span> iHelp</button>
    </div>
   </header>
 )
 const beforeProgram=showCoach?<div className={styles.coachPanel}>
<section aria-labelledby="meet-course-coach">
    <div className={styles.meetHeading}><h2 id="meet-course-coach" className={styles.meet}>{copy.meet}</h2><button ref={directoryTrigger} type="button" className={styles.all} aria-haspopup="dialog" aria-expanded={all} data-course-all-coaches onClick={()=>setAll(true)}>{copy.all}<ArrowRight size={17} aria-hidden="true"/></button></div>
    <div ref={stage} className={[heroStyles.heroStage,styles.stage].join(' ')} data-my-coach-hero={selected.id}>
     <div className={heroStyles.heroPortrait} data-persona={selected.id} aria-hidden="true"><MyCoachHero activation={activation}>{activatedCoach=>
              <MyCoachMotionMedia personaId={selected.id} phase="greeting" context="hero" pilotActivated={activatedCoach===selected.id} deferHiddenHeroMedia />
            }</MyCoachHero></div>
     {course.id==='clarity'&&<SessionProgressRing progress={progress} lang={lang}/>}
     <div className={heroStyles.stageGreeting}><h2>{name}</h2><p>{selected.id==='mira'?copy.mira:localCoachText(selected.role,lang)}</p></div>
     <div className={[heroStyles.stageActions,styles.action].join(' ')}>
      {startHref&&<CoachSessionDocumentLink href={startHref} data-course-greeting-start data-course-selected-coach={selected.id} className={[heroStyles.talkButton,styles.start].join(' ')}><PlayCircle size={22} aria-hidden="true"/><span>{actionLabel}</span><ArrowRight size={19} aria-hidden="true"/></CoachSessionDocumentLink>}
      {paidOffer&&<CourseCartButton sku={paidOffer.id} locale={lang} className={[heroStyles.talkButton,styles.start].join(' ')}/>}
      {!startHref&&!paidOffer&&<p className={styles.unavailable} role="status">{copy.unavailable}</p>}
     </div>
    </div>
    <div className={heroStyles.coachRailHeading}>
     <h2>{copy.choose}</h2>
    </div>
    <div id="course-coach-rail" className={heroStyles.coachRail} role="group" aria-label={copy.choose}>
     {PUBLIC_COACH_RAIL_IDS.map(id=>{
      const persona=getCoachPersona(id)
      if(!persona)return null
      return <button type="button" key={id} className={heroStyles.railCard} aria-pressed={selectedId===id} data-course-coach-choice={id} onClick={()=>choose(id)}>
       <span className={heroStyles.railPortrait} data-persona={id} aria-hidden="true"><img src={courseCoachPortrait(id)} className={heroStyles.railPhoto} alt="" width={288} height={320} loading="lazy" decoding="async"/></span>
       <strong>{localCoachText(persona.name,lang)}</strong><small>{localCoachText(persona.role,lang)}</small>
      </button>
     })}
    </div>
   </section>
   {all&&<MyCoachCourseDirectory lang={lang} selectedId={selectedId} trigger={directoryTrigger} onClose={()=>setAll(false)} onChoose={choose}/>}
 </div>:null
 const footer=<>
  <h2>{copy.details}</h2>
  {course.id==='clarity'&&<p>{copy.terms}</p>}
  {course.draft&&<p>{copy.draft}</p>}
  {course.id==='health'&&<p>{copy.healthNote}</p>}
  {course.price&&!course.available&&!paidOffer&&<p>{course.price} · {copy.priceNote}</p>}
  <Link className={styles.compare} href={'/'+lang+'/my-coach/programs'+(selectedId==='mira'?'':'?coach='+selectedId)} prefetch={false}>{({en:'All programs & details',ru:'Все программы и подробности',es:'Todos los programas y detalles'})[lang]}<ArrowRight size={18} aria-hidden="true"/></Link>
 </>

 return <CourseLanding lang={lang} id={course.id} title={course.title} description={course.description} badge={course.draft?copy.draft:undefined} price={course.price} count={course.id==='acquaintance'?1:course.count} minutes={minutes} rows={rows} programTitle={copy.plan} topContent={topContent} navigation={navigation} beforeProgram={beforeProgram}
  startHref={selfGuided?startHref:canOpen?'#meet-course-coach':null} startLabel={selfGuided?actionLabel:copy.meet}
  unavailableLabel={!canOpen?copy.unavailable:undefined} steps={canOpen?localizedLandingSteps(lang,selfGuided?'self':'coach'):undefined} footer={footer} art={['health','self-discovery','love'].includes(course.id)?'body':'relax'}/>
}
