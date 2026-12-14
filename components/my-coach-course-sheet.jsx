'use client'

import {useCallback,useEffect,useId,useRef,useState} from 'react'
import Link from 'next/link'
import {BookOpen,ChevronRight,X} from 'lucide-react'
import {appFetch} from '@/lib/app/client-fetch'
import {getVisibleCoachPrograms,getCoachProgramComparison} from '@/lib/coach-program-comparison.mjs'
import {coachCourseMenuEntries} from '@/lib/coaching/my-coach-course-menu.mjs'
import {coachCourseTitle} from '@/lib/coaching/course-catalog.mjs'
import {EXPRESS_ANALYSIS_SECONDS,expressAnalysisHref} from '@/lib/coaching/express-analysis-intake.mjs'
import {clarityCoachHref} from '@/lib/coaching/clarity-course.mjs'
import {clarityMyPageRunHref} from '@/lib/coaching/clarity-resume-scope.mjs'
import {COURSE_COPY,courseView} from './app/my-page-course-view'
import {readGreetingCourseHistory} from '@/lib/coaching/greeting-course-runs.mjs'
import {coachSessionHref} from '@/lib/coaching/persona-registry.mjs'
import CoachingDailyAllowance from './coaching-daily-allowance'
import MyCoachCoursePurchaseModal,{isPaidCoursePreview} from './my-coach-course-purchase-modal'
import {paidCourseEntryHref} from '@/lib/coaching/scenario-modules/paid-course-entry-route.mjs'
import covers from './my-coach-program-comparison.module.css'
import styles from './my-coach-course-sheet.module.css'

const words={
  en:{sessions:'Sessions',courses:'Courses',meet:'Get to know me',active:'Active courses',explore:'Explore new programs',completed:'Completed courses',topics:'Choose a session topic',close:'Close',resume:'Continue session',daybook:'Open my Daybook',results:'View results in my Daybook',empty:'No active courses yet.',none:'No completed courses yet.',guest:'Sign in to see your course history.',loading:'Loading your courses…',error:'Course history is unavailable.',retry:'Try again',more:'Load more courses',planned:'Planned price',details:'View course',preview:'Preview',kind:'Coaching course',minute:'min',run:'Enrollment',time:'Course time',status:{not_started:'Upcoming',active:'In progress',paused:'Paused',time_limit:'Complete'}},
  ru:{sessions:'Сессии',courses:'Курсы',meet:'Познакомиться со мной',active:'Активные курсы',explore:'Откройте новые программы',completed:'Завершённые курсы',topics:'Выбрать тему сессии',close:'Закрыть',resume:'Продолжить сессию',daybook:'Открыть мой дневник',results:'Посмотреть результаты в дневнике',empty:'Пока нет активных курсов.',none:'Пока нет завершённых курсов.',guest:'Войдите, чтобы увидеть историю курсов.',loading:'Загружаем ваши курсы…',error:'История курсов сейчас недоступна.',retry:'Попробовать снова',more:'Загрузить ещё курсы',planned:'Плановая цена',details:'О курсе',preview:'Предпросмотр',kind:'Коучинг-курс',minute:'мин',run:'Прохождение',time:'Время курса',status:{not_started:'Предстоит',active:'В процессе',paused:'На паузе',time_limit:'Завершена'}},
  es:{sessions:'Sesiones',courses:'Cursos',meet:'Conóceme',active:'Cursos activos',explore:'Explora nuevos programas',completed:'Cursos completados',topics:'Elige el tema de tu sesión',close:'Cerrar',resume:'Continuar sesión',daybook:'Abrir mi diario',results:'Ver resultados en mi diario',empty:'Todavía no hay cursos activos.',none:'Todavía no hay cursos completados.',guest:'Inicia sesión para ver tu historial de cursos.',loading:'Cargando tus cursos…',error:'El historial de cursos no está disponible.',retry:'Reintentar',more:'Cargar más cursos',planned:'Precio previsto',details:'Ver curso',preview:'Vista previa',kind:'Curso de coaching',minute:'min',run:'Inscripción',time:'Tiempo del curso',status:{not_started:'Pendiente',active:'En curso',paused:'En pausa',time_limit:'Completada'}}
}
const catalogWords={
  en:{details:'Details',choose:'Choose',full:'Full program',plan:'Session plan',preview:'Program preview',format:'Format',intake:'Clarify your situation, identify the main difficulty and define the outcome of this session.',newYear:'Planned guided practice: clarify a wish, find an inner resource and choose a realistic next step. Price is not confirmed.'},
  ru:{details:'Детали',choose:'Выбрать',full:'Вся программа',plan:'План сессий',preview:'Предпросмотр программы',format:'Формат',intake:'Проясните ситуацию, определите основную трудность и желаемый результат сессии.',newYear:'Плановая практика: проясните желание, найдите внутренний ресурс и выберите реалистичный следующий шаг. Цена уточняется.'},
  es:{details:'Detalles',choose:'Elegir',full:'Programa completo',plan:'Plan de sesiones',preview:'Vista del programa',format:'Formato',intake:'Aclara tu situación, identifica la dificultad principal y define el resultado de la sesión.',newYear:'Práctica prevista: aclara un deseo, encuentra un recurso interior y elige un próximo paso realista. Precio por confirmar.'}
}
const blank={cards:[],owned:[],nextCursor:null,therapyCursor:null,phase:'loading',incomplete:false}

function OwnedCourseCard({card,lang,therapyPresentation}){
  const t=words[lang],labels=COURSE_COPY[lang],view=courseView(card,lang)
  if(!view)return null
  const therapy=card.kind==='therapy'?therapyPresentation:null
  const number=new Intl.NumberFormat(lang,{maximumFractionDigits:1})
  const minutes=ms=>number.format(Math.floor(ms/6000)/10)
  const known=Number.isInteger(card.percent)&&card.percent>=0&&card.percent<=100
  return <article className={styles.card} data-course-enrollment={card.key}>
    <div className={styles.cardHead}><span className={covers.art} data-art={view.art||card.kind} aria-hidden="true"/><div><h4>{therapy?.title?.[lang]||view.title}</h4>{view.detail&&<small>{view.detail}</small>}</div>
      {known?<div className={styles.ring} role="progressbar" aria-label={labels.progress} aria-valuemin={0} aria-valuemax={100} aria-valuenow={card.percent} style={{'--progress':card.percent+'%'}}><strong>{card.percent}%</strong></div>:<small>{labels.unknown}</small>}
    </div>
    {card.kind==='therapy'&&Array.isArray(card.days)&&<ol className={styles.rows}>{card.days.map((day,i)=><li key={day.protocolId}><span>{therapy?.sessions?.[day.sessionId]?.[lang]||labels.session+' '+(i+1)}</span><small>{t.status[day.status]} · {minutes(day.elapsedMs)} / {minutes(day.targetMs)} {t.minute}</small></li>)}</ol>}
    {card.kind==='business-coaching'&&Array.isArray(card.lessons)&&<ol className={styles.rows}>{card.lessons.map(lesson=><li key={lesson.lesson}><span>{lesson.title[lang]}</span><small>{['completed','closed'].includes(lesson.state)?labels[lesson.state]:t.status[lesson.state]}</small></li>)}</ol>}
    <Link className={styles.primary} href={view.href} prefetch={false}><BookOpen size={16}/>{t.details}<ChevronRight size={16}/></Link>
  </article>
}

function RunHistory({accountId,course,completed,personaId,lang}){
  const t=words[lang],request=useRef(null),[page,setPage]=useState(blank)
  const load=useCallback(async(previous=null)=>{
    request.current?.abort()
    const controller=new AbortController();request.current=controller
    setPage(previous?{...previous,phase:'loadingMore'}:blank)
    try{
      const next=await readGreetingCourseHistory(appFetch,accountId,controller.signal,previous)
      if(!controller.signal.aborted)setPage({...next,phase:'ready'})
    }catch{
      if(!controller.signal.aborted)setPage({...blank,phase:'error'})
    }
  },[accountId])
  useEffect(()=>{
    if(!accountId)return
    const refresh=()=>{request.current?.abort();setPage(blank);if(document.visibilityState!=='hidden')void load()}
    const restore=event=>{if(event.persisted)refresh()}
    refresh();document.addEventListener('visibilitychange',refresh);window.addEventListener('pageshow',restore)
    return()=>{request.current?.abort();document.removeEventListener('visibilitychange',refresh);window.removeEventListener('pageshow',restore)}
  },[accountId,load])
  const matching=page.cards.filter(card=>card.complete===completed&&card.days.some(day=>day.status!=='not_started'))
  const owned=page.owned.filter(card=>(card.state==='completed')===completed)
  const more=Boolean(page.nextCursor||page.therapyCursor||page.businessCursor)
  return <section className={styles.section}>
    <h3>{completed?t.completed:t.active}</h3>
    {!accountId?<p>{t.guest}</p>:<>
      {matching.map(card=><RunCard key={card.id} card={card} course={course} personaId={personaId} lang={lang}/>)}
      {owned.map(card=><OwnedCourseCard key={card.key} card={card} lang={lang} therapyPresentation={page.therapyPresentation}/>)}
      {page.phase==='ready'&&!page.incomplete&&!matching.length&&!owned.length&&!more&&<p>{completed?t.none:t.empty}</p>}
      {['loading','loadingMore'].includes(page.phase)&&<p role="status">{t.loading}</p>}
      {(page.phase==='error'||page.phase==='ready'&&page.incomplete)&&<p role="status">{COURSE_COPY[lang].partial} <button type="button" onClick={()=>load()}>{t.retry}</button></p>}
      {more&&page.phase==='ready'&&<button type="button" onClick={()=>load(page)}>{t.more}</button>}
    </>}
  </section>
}
function RunCard({card,course,personaId,lang}){
  const t=words[lang],minutes=ms=>new Intl.NumberFormat(lang,{maximumFractionDigits:1}).format(Math.floor(ms/6000)/10)
  const daybook=clarityMyPageRunHref(lang,{kind:'clarity',id:card.id})
  return <article className={styles.card} data-course-run={card.id}>
    <div className={styles.cardHead}><span className={covers.art} data-art={course.id} aria-hidden="true"/><div><h4>{course.title}</h4><small>{t.run} {card.ordinal}</small></div>
      <div className={styles.ring} role="progressbar" aria-valuenow={card.percent} aria-valuemin={0} aria-valuemax={100} style={{'--progress':card.percent+'%'}} aria-label={t.time+' '+card.percent+'%'}><strong>{card.percent}%</strong></div></div>
    <p>{t.time} · {minutes(card.elapsedMs)} / {minutes(card.targetMs)} {t.minute}</p>
    {!card.complete&&<ol className={styles.rows}>{card.days.map((day,i)=><li key={day.protocolId}><span>{course.rows[i].title}</span><small>{t.status[day.status]} · {minutes(day.elapsedMs)} / {minutes(day.elapsedMs+day.remainingMs)} {t.minute} · {day.percent}%</small></li>)}</ol>}
    <div className={styles.actions}>{!card.complete&&<Link className={styles.primary} href={clarityCoachHref(coachSessionHref(lang,personaId),card.day,card.id)} prefetch={false}>{t.resume}<ChevronRight size={16}/></Link>}
      <Link href={daybook} prefetch={false}><BookOpen size={16}/>{card.complete?t.results:t.daybook}</Link></div>
  </article>
}
function CourseCatalog({programs,lang,personaId,onPurchase,newYearEntry}){
  const t=words[lang],labels=catalogWords[lang]||catalogWords.en
  const [expanded,setExpanded]=useState(null),detailsId=useId()
  const entries=coachCourseMenuEntries(lang,personaId,programs,newYearEntry)
  return <section className={styles.catalog} aria-label={t.explore} data-coach-current-course-menu>{entries.map(entry=>{
    const course=entry.program
    const paidIntroHref=isPaidCoursePreview(course,lang)?paidCourseEntryHref(lang,course.id,'standard',personaId):null
    const paidPreview=entry.href&&['dreams-coaching','advanced-anti-stress'].includes(entry.id)&&isPaidCoursePreview(course,lang)
    const label=labels.choose+' · '+entry.title
    const isExpanded=expanded===entry.id,regionId=detailsId+'-'+entry.id
    return <article className={styles.catalogRow} key={entry.id} data-coach-course-menu-item={entry.id}>
      <span className={covers.art} data-art={entry.art} aria-hidden="true"/>
      <div className={styles.catalogText}><h4>{entry.title}</h4><p>{entry.description}</p><small data-coach-course-menu-summary>{entry.summary}</small>
        {entry.variants.map(variant=><small key={variant.id} data-coach-course-menu-variant={variant.id}>{variant.title} · {variant.summary}</small>)}
        {entry.status&&<small data-coach-course-menu-status>{entry.status}</small>}
      </div>
      <div className={styles.catalogActions}>
        <button type="button" className={styles.catalogAction} data-coach-course-menu-details aria-label={labels.details+' · '+entry.title} aria-expanded={isExpanded} aria-controls={regionId} onClick={()=>setExpanded(isExpanded?null:entry.id)}>{labels.details}</button>
        {paidIntroHref?<Link className={styles.catalogChoose} aria-label={label} data-coach-course-menu-choose data-coach-course-purchase-trigger={course.id} href={paidIntroHref} prefetch={false}>{labels.choose}</Link>:
        entry.sessions?.length>1?<button type="button" className={styles.catalogChoose} aria-label={label} data-coach-course-menu-choose aria-expanded={isExpanded} aria-controls={regionId} onClick={()=>setExpanded(entry.id)}>{labels.choose}</button>:
        entry.href?(entry.id==='express-coaching'?
          <a className={styles.topics} data-coach-course-express-analysis data-coach-greeting-action-seconds={EXPRESS_ANALYSIS_SECONDS} href={expressAnalysisHref(lang,personaId)} aria-label={label} data-coach-course-menu-choose>{labels.choose}</a>:
          paidPreview?<button type="button" className={styles.catalogChoose} aria-label={label} aria-haspopup="dialog" data-coach-course-menu-choose data-coach-course-purchase-trigger={course.id} onClick={()=>onPurchase({...course,title:entry.title,description:entry.description})}>{labels.choose}</button>:
          <Link className={styles.catalogChoose} href={entry.href} prefetch={false} aria-label={label} data-coach-course-menu-choose>{labels.choose}</Link>):
          <button type="button" className={styles.catalogChoose} aria-label={label} data-coach-course-menu-choose disabled>{labels.choose}</button>}
      </div>
      <div id={regionId} className={styles.catalogDetails} hidden={!isExpanded}>
        {isExpanded&&<>
          <p>{entry.id==='express-coaching'?labels.intake:entry.id==='new-year-dream-session'?labels.newYear:course?.description||entry.description}</p>
          {course?.rows?.length>0&&<><strong>{labels.plan}</strong><ol>{course.rows.map((row,index)=><li key={row.id||index}>{row.title}</li>)}</ol></>}
          {entry.sessions?.length?<ol>{entry.sessions.map(session=><li key={session.id}><Link href={session.href} prefetch={false}>{session.title}</Link></li>)}</ol>:entry.href&&entry.id!=='express-coaching'&&<Link href={entry.href} prefetch={false}>{labels.full}<ChevronRight size={16} aria-hidden="true"/></Link>}
        </>}
      </div>
    </article>
  })}</section>
}
export default function MyCoachCourseSheet({mode,lang,personaId,name,accountId,allowance,onClose,canMeet,onMeet,onTopics,nativeVoiceNotice,newYearEntry=null}){
  const ref=useRef(null),t=words[lang],{programs}=getVisibleCoachPrograms(lang),sessions=mode==='sessions'
  const historyCourse=accountId?getCoachProgramComparison(lang).programs.find(course=>course.id==='clarity'):null
  const [purchaseCourse,setPurchaseCourse]=useState(null)
  useEffect(()=>{ref.current?.showModal()},[])
  const portrait={harry:'harry-soft-still.webp',genie:'genie-calm-loop-poster.webp',caesar:'caesar-emblem.svg'}[personaId]||personaId+'-still.webp'
  return <><dialog ref={ref} className={styles.sheet} data-coach-course-sheet={mode} aria-labelledby={'coach-sheet-'+mode} onClose={onClose} onClick={event=>{
    if(event.target.closest?.('a[href]')&&!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey){ref.current.close();return}
    if(event.target!==event.currentTarget)return
    const rect=event.currentTarget.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)ref.current.close()
  }}><header className={styles.header}><h2 id={'coach-sheet-'+mode}>{sessions?t.sessions:t.courses}</h2><button type="button" aria-label={t.close} onClick={()=>ref.current.close()}><X size={22}/></button></header>
    <CoachingDailyAllowance value={allowance}/>
    {sessions&&nativeVoiceNotice&&<p id="hh-sheet-native-voice">{nativeVoiceNotice}</p>}
    {sessions?<div className={styles.coach}><img src={'/images/holistic-house/my-coach-motion/'+portrait} width="60" height="68" alt=""/><div><strong>{name}</strong><button type="button" disabled={!canMeet} aria-describedby={nativeVoiceNotice?'hh-sheet-native-voice':undefined} onClick={onMeet}>{coachCourseTitle('acquaintance',lang)}<ChevronRight size={16}/></button></div></div>:<CourseCatalog programs={programs} lang={lang} personaId={personaId} onPurchase={setPurchaseCourse} newYearEntry={newYearEntry}/>}
    <RunHistory key={accountId||'guest'} accountId={accountId} course={historyCourse} completed={!sessions} lang={lang} personaId={personaId}/>
    {sessions&&onTopics&&<button type="button" className={styles.topics} onClick={onTopics}>{t.topics}<ChevronRight size={16}/></button>}
  </dialog>{purchaseCourse&&<MyCoachCoursePurchaseModal key={purchaseCourse.id+':'+lang} course={purchaseCourse} lang={lang} personaId={personaId} onClose={()=>setPurchaseCourse(null)}/>}</>
}
